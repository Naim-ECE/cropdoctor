export const metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <article className="mx-auto max-w-2xl space-y-3 text-sm text-gray-700">
      <h1 className="text-2xl font-bold text-leaf-900">Privacy Policy</h1>
      <h2 className="font-semibold text-gray-900">What we collect</h2>
      <p>Your e-mail address (for sign-in and receipts), the photos you upload for analysis, the AI result, and basic usage and traffic data. We store a one-way hash of your IP address for abuse prevention, not the address itself.</p>
      <h2 className="font-semibold text-gray-900">Photos</h2>
      <p>Photos are sent to Google’s Gemini API to produce your diagnosis. We do not store the photo file; we keep a fingerprint of it so identical photos do not need to be analysed twice.</p>
      <h2 className="font-semibold text-gray-900">Payments</h2>
      <p>Payments are handled by our merchant of record, Polar. We never see or store your card details. We receive your e-mail, the order and the amount.</p>
      <h2 className="font-semibold text-gray-900">Cookies and analytics</h2>
      <p>We use essential cookies to keep you signed in and to link a free preview to your browser. A traffic-analytics script measures visits.</p>
      <h2 className="font-semibold text-gray-900">Your rights</h2>
      <p>You can ask us to delete your account and data at any time by contacting us at the support e-mail shown at checkout.</p>
    </article>
  );
}
