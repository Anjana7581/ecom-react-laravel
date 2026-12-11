<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Product, Category, Brand, Order, UserAddress, Setting, WishlistItem, Banner};
use App\Services\CartService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class StorefrontController extends Controller
{
    private function productData(Product $p): array
{
    $p->loadMissing([
        'brand',
        'category',
        'variants',
        'approvedReviews.user',
    ]);

    $reviews = $p->approvedReviews;

    $variants = $p->variants->map(function ($v) use ($p) {
        return [
            'id' => $v->id,
            'name' => $v->name,
            'sku' => $v->sku,
            'stock' => (int) $v->stock,

            'price' => $v->price !== null
                ? (float) $v->price
                : (float) $p->price,

            'sale_price' => $v->sale_price !== null
                ? (float) $v->sale_price
                : null,

            'final_price' => (float) $v->final_price,

            'image_url' => $v->image_url ?: $p->image_url,

            'description' => $v->description,

            'specifications' => $v->specifications ?? [],

            'attributes' => $v->attributes ?? [],
        ];
    })->values();

    $reviewCount = $reviews->count();

    $reviewDistribution = [];

    foreach (range(1, 5) as $star) {
        $reviewDistribution[$star] = $reviews
            ->where('rating', $star)
            ->count();
    }

    return [
        'id' => $p->id,
        'name' => $p->name,
        'slug' => $p->slug,
        'sku' => $p->sku,

        'description' => $p->description,

        'price' => (float) $p->price,

        'sale_price' => $p->sale_price !== null
            ? (float) $p->sale_price
            : null,

        'final_price' => (float) $p->final_price,

        'on_sale' => (bool) $p->on_sale,

        'discount_percent' => $p->discount_percent,

        'stock' => (int) $p->stock,

        'available_stock' => (int) $p->available_stock,

        'image_url' => $p->image_url,

        'gallery_urls' => $p->gallery_urls ?? [],

        'badge' => $p->badge,

        'unit' => $p->unit_label,

        'created_at' => $p->created_at?->toISOString(),

        'is_new' => $p->created_at
            ? $p->created_at->gt(now()->subDays(30))
            : false,

        'warranty' => $p->warranty,

        'specifications' => $p->specifications ?? [],

        'colors' => $p->colors ?? [],

        'category' => $p->category ? [
            'id' => $p->category->id,
            'name' => $p->category->name,
            'slug' => $p->category->slug,
        ] : null,

        'brand' => $p->brand ? [
            'id' => $p->brand->id,
            'name' => $p->brand->name,
            'slug' => $p->brand->slug,
        ] : null,

        'variants' => $variants,

        'reviews_count' => $reviewCount,

        'reviews_average' => $reviewCount
            ? round((float) $reviews->avg('rating'), 1)
            : 0,

        'reviews_distribution' => $reviewDistribution,
    ];
}

    public function bootstrap(Request $r, CartService $cart)
    {
        $items=$cart->items();
        $setting=Setting::first();
        return response()->json([
            'site'=>['name'=>$setting?->site_name ?: config('store.name'),'tagline'=>$setting?->tagline ?: config('store.tagline'),'logo'=>$setting?->logo ? asset('storage/'.$setting->logo) : null,'whatsapp'=>$setting?->whatsapp ?: config('store.whatsapp'),'marquee'=>$setting?->marquee_text,'facebook'=>$setting?->facebook,'instagram'=>$setting?->instagram,'youtube'=>$setting?->youtube,'x_link'=>$setting?->x_link,'footer_about'=>$setting?->footer_about,'footer_copyright'=>$setting?->footer_copyright,'phone'=>$setting?->phone,'email'=>$setting?->email,'address'=>$setting?->address],
            'categories'=>Category::where('is_active',true)->orderBy('name')->get()->map(fn($c)=>['id'=>$c->id,'name'=>$c->name,'slug'=>$c->slug,'image_url'=>$c->image_url,'products_count'=>$c->products()->where('is_active',true)->count()]),
            'brands'=>Brand::where('is_active',true)->orderBy('name')->get(['id','name','slug']),
            'cart_count'=>$items->sum('qty'),
            'user'=>$r->user() ? ['id'=>$r->user()->id,'name'=>$r->user()->name,'email'=>$r->user()->email] : null,
            'csrf'=>csrf_token(),
        ]);
    }

    public function home()
    {
        $products = Product::active()->with(['brand','category','variants'])->latest()->take(12)->get();
        $featured = Product::active()->with(['brand','category','variants'])->where('stock','>',0)->inRandomOrder()->take(8)->get();
        $categories = Category::where('is_active',true)->withCount(['products'=>fn($q)=>$q->where('is_active',true)])->orderBy('name')->get();
        $brands = Brand::where('is_active',true)->withCount(['products'=>fn($q)=>$q->where('is_active',true)])->orderBy('name')->get();
        $liveBanners = Banner::live()->orderBy('sort_order')->orderBy('id')->get();
        $bannerGroups = $liveBanners->groupBy('position')->map(fn($group) => $group->map(fn($b) => [
            'id'=>$b->id, 'title'=>$b->title, 'text'=>$b->subtitle,
            'cta'=>$b->cta_label ?: 'Shop Now', 'link'=>$b->cta_url ?: '/shop',
            'image'=>$b->image_url,
        ])->values());

        return response()->json([
            'new_arrivals'=>$products->take(8)->map(fn($p)=>$this->productData($p)),
            'featured'=>$featured->map(fn($p)=>$this->productData($p)),
            'categories'=>$categories->map(fn($c)=>['id'=>$c->id,'name'=>$c->name,'slug'=>$c->slug,'image_url'=>$c->image_url,'products_count'=>$c->products_count]),
            'brands'=>$brands,
            'banners'=>$bannerGroups,
        ]);
    }

    public function products(Request $r)
    {
        $q=Product::active()->with(['brand','category','variants']);
        if($r->filled('q')) $q->where(fn($x)=>$x->where('name','like','%'.$r->q.'%')->orWhere('sku','like','%'.$r->q.'%'));
        if($r->filled('category')) $q->whereHas('category',fn($x)=>$x->whereIn('slug',(array)$r->category));
        if($r->filled('brand')) $q->whereHas('brand',fn($x)=>$x->whereIn('slug',(array)$r->brand));
        if($r->boolean('in_stock')) $q->where('stock','>',0);
        if($r->boolean('on_sale')) $q->whereNotNull('sale_price')->whereColumn('sale_price','<','price');
        if($r->filled('min')) $q->whereRaw('COALESCE(sale_price, price) >= ?',[(float)$r->min]);
        if($r->filled('max')) $q->whereRaw('COALESCE(sale_price, price) <= ?',[(float)$r->max]);
        match($r->get('sort','newest')) {
            'price_asc'=>$q->orderByRaw('COALESCE(sale_price, price) asc'),
            'price_desc'=>$q->orderByRaw('COALESCE(sale_price, price) desc'),
            'name'=>$q->orderBy('name'),
            default=>$q->latest(),
        };
        $page=$q->paginate(12)->withQueryString();
        return response()->json(['data'=>$page->getCollection()->map(fn($p)=>$this->productData($p)),'meta'=>['current_page'=>$page->currentPage(),'last_page'=>$page->lastPage(),'total'=>$page->total()]]);
    }

public function product(string $slug)
{
    $p = Product::active()
        ->where('slug', $slug)
        ->with([
            'brand',
            'category',
            'subCategory',
            'variants',
            'approvedReviews.user',
        ])
        ->firstOrFail();

    $related = Product::active()
        ->where('id', '!=', $p->id)
        ->where('category_id', $p->category_id)
        ->with([
            'brand',
            'category',
            'variants',
        ])
        ->latest()
        ->take(4)
        ->get();

    $reviews = $p->approvedReviews;

    $reviewCount = $reviews->count();

    $distribution = [];

    foreach (range(1, 5) as $star) {
        $distribution[$star] = $reviews
            ->where('rating', $star)
            ->count();
    }

    return response()->json([
        'product' => $this->productData($p),

        'related' => $related->map(
            fn ($product) => $this->productData($product)
        )->values(),

        'reviews' => $reviews->map(function ($review) {
            return [
                'id' => $review->id,
                'rating' => (int) $review->rating,
                'title' => $review->title,
                'review' => $review->review,
                'name' => $review->user?->name,
                'created_at' => $review->created_at?->toISOString(),
            ];
        })->values(),

        'review_summary' => [
            'count' => $reviewCount,

            'average' => $reviewCount
                ? round((float) $reviews->avg('rating'), 1)
                : 0,

            'distribution' => $distribution,
        ],
    ]);
}

    public function cart(CartService $cart)
    {
        $items=$cart->items();
        return response()->json(['items'=>$items->map(fn($i)=>['key'=>$i->key,'product'=>$this->productData($i->product),'variant_id'=>$i->variant_id,'variant_name'=>$i->variant_name,'image'=>$i->image,'qty'=>$i->qty,'max'=>$i->max,'unit_price'=>$i->unit_price,'line_total'=>$i->line_total]),'totals'=>$cart->totals($items)]);
    }

    public function addCart(Request $r, CartService $cart)
    {
        $d=$r->validate(['product_id'=>'required|integer|exists:products,id','variant_id'=>'nullable|integer','qty'=>'required|integer|min:1|max:99']);
        $p=Product::active()->with('variants')->findOrFail($d['product_id']);
        $v=!empty($d['variant_id']) ? $p->variants->firstWhere('id',(int)$d['variant_id']) : null;
        if(!empty($d['variant_id']) && !$v) return response()->json(['message'=>'Invalid product option.'],422);
        $stock=$v ? (int)$v->stock : (int)$p->stock;
        $key=$p->id.'|'.($v ? 'v'.$v->id : '');
        $current=(int)session('cart.'.$key,0);
        if($stock < $current+(int)$d['qty']) return response()->json(['message'=>'Not enough stock available.'],422);
        session()->put('cart.'.$key,$current+(int)$d['qty']);
        return $this->cart($cart);
    }

    public function updateCart(Request $r, CartService $cart)
    {
        $d=$r->validate(['items'=>'required|array','items.*.key'=>'required|string','items.*.qty'=>'required|integer|min:0|max:99']);
        $all=session('cart',[]);
        foreach($d['items'] as $line){ if($line['qty']===0) unset($all[$line['key']]); else $all[$line['key']]=$line['qty']; }
        session(['cart'=>$all]);
        return $this->cart($cart);
    }

    public function wishlist(Request $r)
    {
        abort_unless($r->user(),401);
        $items=WishlistItem::where('user_id',$r->user()->id)->with('product.brand','product.category')->latest()->get();
        return response()->json(['data'=>$items->map(fn($i)=>$this->productData($i->product))]);
    }

    public function toggleWishlist(Request $r, Product $product)
    {
        abort_unless($r->user(),401);
        $item=WishlistItem::where('user_id',$r->user()->id)->where('product_id',$product->id)->first();
        if($item){$item->delete();$saved=false;}else{WishlistItem::create(['user_id'=>$r->user()->id,'product_id'=>$product->id]);$saved=true;}
        return response()->json(['saved'=>$saved]);
    }

    public function signin(Request $r)
    {
        $d=$r->validate(['email'=>'required|email','password'=>'required|string','remember'=>'nullable|boolean']);
        if(!Auth::attempt(['email'=>$d['email'],'password'=>$d['password']],$r->boolean('remember'))) return response()->json(['message'=>'Email or password is incorrect.'],422);
        if($r->user()?->isAdmin()){Auth::logout();return response()->json(['message'=>'Use the admin login page.'],403);}
        $r->session()->regenerate();
        return response()->json(['user'=>['name'=>$r->user()->name,'email'=>$r->user()->email]]);
    }

    public function signup(Request $r)
    {
        $d=$r->validate(['fname'=>'required|string|max:50','lname'=>'required|string|max:50','email'=>'required|email|max:255|unique:users,email','password'=>['required','confirmed',Password::min(8)],'terms'=>'accepted']);
        $user=\App\Models\User::create(['name'=>$d['fname'].' '.$d['lname'],'email'=>$d['email'],'password'=>$d['password'],'is_admin'=>false]);
        Auth::login($user);$r->session()->regenerate();
        return response()->json(['user'=>['name'=>$user->name,'email'=>$user->email]],201);
    }

    public function logout(Request $r)
    {
        Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();
        return response()->json(['ok'=>true]);
    }

    public function account(Request $r)
    {
        abort_unless($r->user(),401);
        $u=$r->user();
        return response()->json(['user'=>['name'=>$u->name,'email'=>$u->email],'addresses'=>$u->addresses()->orderByDesc('is_default')->get(),'orders'=>$u->orders()->with('items')->latest()->take(20)->get()]);
    }

    public function updateProfile(Request $r)
    {
        abort_unless($r->user(),401);
        $d=$r->validate(['name'=>'required|string|max:120','email'=>'required|email|max:255|unique:users,email,'.$r->user()->id]);
        $r->user()->update($d);
        return response()->json(['user'=>['name'=>$r->user()->name,'email'=>$r->user()->email]]);
    }

    public function storeAddress(Request $r)
    {
        abort_unless($r->user(),401);
        $d=$r->validate(['label'=>'nullable|string|max:50','name'=>'required|string|max:120','phone'=>'required|string|max:20','address'=>'required|string|max:500','post_name'=>'required|string|max:100','city'=>'required|string|max:100','state'=>'required|string|max:100','pincode'=>'required|digits:6']);
        $d['label']=$d['label'] ?: 'Home';
        $d['is_default']=!$r->user()->addresses()->exists();
        if($d['is_default']) $r->user()->addresses()->update(['is_default'=>false]);
        $address=$r->user()->addresses()->create($d);
        return response()->json(['address'=>$address],201);
    }

    public function deleteAddress(Request $r, UserAddress $address)
    {
        abort_unless($r->user(),401);
        abort_unless($address->user_id===$r->user()->id,404);
        $wasDefault=$address->is_default;
        $address->delete();
        if($wasDefault) $r->user()->addresses()->latest()->first()?->update(['is_default'=>true]);
        return response()->json(['ok'=>true]);
    }

    public function orderDetail(Request $r, string $number)
    {
        abort_unless($r->user(),401);
        $order=$r->user()->orders()->with('items')->where('order_number',$number)->firstOrFail();
        return response()->json(['order'=>$order]);
    }

    public function contact(Request $r)
    {
        $d=$r->validate(['name'=>'required|string|max:100','email'=>'required|email','subject'=>'nullable|string|max:150','message'=>'required|string|max:5000']);
        $setting=Setting::first();$to=$setting?->contact_email ?: config('mail.from.address');
        if(!$to) return response()->json(['message'=>'Contact email is not configured.'],422);
        Mail::send('emails.contact-admin',['data'=>$d],fn($m)=>$m->to($to)->replyTo($d['email'],$d['name'])->subject($d['subject'] ?: 'New website enquiry'));
        return response()->json(['message'=>'Thank you. Your message has been sent.']);
    }
}
