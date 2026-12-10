export const metadata = { title: "Terms of Service" };

export default function Terms() {
  return (
    <article className="mx-auto max-w-2xl space-y-3 text-sm text-gray-700">
      <h1 className="text-2xl font-bold text-leaf-900">Terms of Service</h1>
      <p>By using this service you agree to these terms. The service provides AI-generated, general guidance about plant health from photos you upload.</p>
      <h2 className="font-semibold text-gray-900">No professional advice</h2>
      <p>Results are informational only and may be wrong. They are not a substitute for a qualified agronomist or local extension officer. You are responsible for decisions you take, for following product labels and for obeying local regulations.</p>
      <h2 className="font-semibold text-gray-900">Credits</h2>
      <p>Credits are purchased once, are used one per full diagnosis, are not transferable and are not redeemable for cash. We may change prices for future purchases.</p>
      <h2 className="font-semibold text-gray-900">Acceptable use</h2>
      <p>Do not upload unlawful content, attempt to abuse, overload or reverse-engineer the service, or resell results automatically. We may limit or suspend abusive use.</p>
      <h2 className="font-semibold text-gray-900">Availability and liability</h2>
      <p>The service is provided “as is”. To the extent permitted by law we are not liable for indirect losses, crop losses or lost profits. Our total liability is limited to the amount you paid in the last 12 months.</p>
      <p className="text-xs text-gray-500">Contact: use the support e-mail shown at checkout.</p>
    </article>
  );
}
