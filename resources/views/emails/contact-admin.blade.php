<!doctype html><html><body style="font-family:Arial,sans-serif;color:#222;line-height:1.6">
<h2>New website enquiry</h2>
<p><strong>Name:</strong> {{ $data['name'] }}</p>
<p><strong>Email:</strong> {{ $data['email'] }}</p>
<p><strong>Subject:</strong> {{ $data['subject'] ?? 'General enquiry' }}</p>
<hr><p>{{ $data['message'] }}</p>
</body></html>