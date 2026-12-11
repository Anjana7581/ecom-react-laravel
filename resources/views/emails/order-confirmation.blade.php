<!doctype html><html><body style="font-family:Arial,sans-serif;color:#222;line-height:1.6;background:#f7f7f7;padding:24px">
<div style="max-width:640px;margin:auto;background:#fff;padding:28px;border:1px solid #eee">
<h2 style="margin-top:0">Thank you for your order, {{ $order->name }}!</h2>
<p>Your order <strong>{{ $order->order_number }}</strong> has been confirmed.</p>
<table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse">
@foreach($order->items as $item)
<tr style="border-bottom:1px solid #eee"><td>{{ $item->name }} × {{ $item->qty }} @if($item->variant_name) ({{ $item->variant_name }}) @endif</td><td align="right">₹{{ number_format((float)$item->line_total,2) }}</td></tr>
@endforeach
</table>
<p><strong>Order total:</strong> ₹{{ number_format((float)$order->total,2) }}</p>
@if($order->payment_method === 'cod')
<p><strong>COD confirmation fee received:</strong> ₹{{ number_format((float)$order->cod_confirmation_fee,2) }} (non-refundable).<br><strong>Balance payable on delivery:</strong> ₹{{ number_format((float)$order->cod_balance,2) }}.</p>
@else
<p><strong>Payment status:</strong> Paid.</p>
@endif
<p>We will keep you updated as your order is processed.</p>
<p>Thank you,<br>{{ config('store.name') }}</p>
</div></body></html>