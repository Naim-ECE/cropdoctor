import { PricingCards } from "@/components/PricingCards";
import { Uploader } from "@/components/Uploader";

const faqs: [string, string][] = [
  ["Which plants does it work for?", "Vegetables, fruit, cereals, ornamentals and houseplants. It works best with a sharp, close-up photo of the affected leaf, stem or fruit in daylight."],
  ["Is the free preview really free?", "Yes. You see the diagnosis, its severity and our confidence for free. The full treatment plan, causes and prevention steps are unlocked with 1 credit."],
  ["How accurate is it?", "It is a strong first opinion, not a lab test. We show our confidence and tell you when to ask a local expert. Always follow product labels and local rules."],
  ["Do credits expire? Is it a subscription?", "No and no. You pay once, and credits stay in your account until you use them."],
  ["What if I am not happy?", "See our refund policy. If the tool does not help you, write to us and we will make it right."],
];

export default function Home() {
  return (
    <div className="space-y-16">
      <section className="space-y-6 text-center">
        <p className="mx-auto inline-flex animate-fade-up items-center gap-2 rounded-full bg-leaf-100 px-3 py-1 text-xs font-semibold text-leaf-700">🌱 AI plant doctor · free preview</p>
        <h1 className="mx-auto max-w-3xl animate-fade-up text-3xl font-extrabold leading-tight text-leaf-900 [animation-delay:80ms] sm:text-5xl">Snap a sick leaf. Know what is wrong in seconds.</h1>
        <p className="mx-auto max-w-2xl animate-fade-up text-base text-gray-600 [animation-delay:160ms] sm:text-lg">Upload a photo and get the likely disease, how serious it is, and a step-by-step treatment plan. Built for growers, gardeners and farm advisors.</p>
        <div className="mx-auto max-w-xl animate-fade-up text-left [animation-delay:240ms]">
          <Uploader />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["📸", "1. Upload a photo", "Take it with your phone. We shrink it automatically."],
          ["🔍", "2. Free diagnosis", "See the likely problem, severity and confidence instantly."],
          ["📋", "3. Get the plan", "Unlock ordered treatment steps, causes and prevention tips."],
        ].map(([icon, title, text]) => (
          <div key={title} className="card text-center hover:-translate-y-1 hover:shadow-lg hover:shadow-leaf-500/10">
            <div className="text-4xl">{icon}</div>
            <h3 className="mt-2 font-semibold text-leaf-900">{title}</h3>
            <p className="mt-1 text-sm text-gray-600">{text}</p>
          </div>
        ))}
      </section>

      <section id="pricing" className="scroll-mt-20 space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Simple pricing. Pay once.</h2>
          <p className="mt-1 text-sm text-gray-600">1 credit = 1 full diagnosis and treatment plan.</p>
        </div>
        <PricingCards />
      </section>

      <section className="mx-auto max-w-2xl space-y-3">
        <h2 className="text-center text-2xl font-bold text-leaf-900">Questions</h2>
        {faqs.map(([q, a]) => (
          <details key={q} className="card group cursor-pointer open:shadow-md">
            <summary className="font-semibold text-gray-900 marker:text-leaf-600">{q}</summary>
            <p className="mt-2 text-sm text-gray-600">{a}</p>
          </details>
        ))}
      </section>
    </div>
  );
}
