/**
 * Fills the admin with realistic FAKE leads so you can see how it works.
 * Every demo row uses an @demo.terraya.test email, so it can be removed
 * cleanly without touching real data:
 *
 *   npx tsx scripts/seed-demo.ts          add demo data (replaces earlier demo rows)
 *   npx tsx scripts/seed-demo.ts --clear  remove demo data only
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const DOMAIN = "demo.terraya.test";
const ago = (days: number, hours = 0) => new Date(Date.now() - days * 86_400_000 - hours * 3_600_000);
const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=80`;

async function clear() {
  const where = { email: { endsWith: `@${DOMAIN}` } };
  const [a, b, c, d, e] = await Promise.all([
    prisma.inquiry.deleteMany({ where }),
    prisma.consultationRequest.deleteMany({ where }),
    prisma.propertyRequest.deleteMany({ where }),
    prisma.listingSubmission.deleteMany({ where }),
    prisma.newsletterSignup.deleteMany({ where }),
  ]);
  return a.count + b.count + c.count + d.count + e.count;
}

async function main() {
  const removed = await clear();
  if (process.argv.includes("--clear")) {
    console.log(`Removed ${removed} demo rows.`);
    return;
  }
  const props = await prisma.property.findMany({ select: { id: true }, take: 4 });
  const pid = (i: number) => props[i % Math.max(props.length, 1)]?.id ?? null;
  const e = (n: string) => `${n}@${DOMAIN}`;

  await prisma.inquiry.createMany({
    data: [
      { name: "Amélie Fontaine", email: e("amelie"), phone: "+33 6 12 34 56 78", propertyId: pid(0), budget: "€6–8M", status: "NEW", message: "Bonjour, nous sommes très intéressés par cette villa. Serait-il possible d'organiser une visite fin novembre ? Nous venons de Paris avec mon mari.", createdAt: ago(0, 2) },
      { name: "James Whitaker", email: e("james"), phone: "+44 7700 900123", propertyId: pid(1), budget: "€4,000 / month", status: "NEW", message: "Looking for a 6-month rental from January. Is the pavilion available furnished, and are pets allowed? We have a small dog.", createdAt: ago(1, 5) },
      { name: "Youssef El Idrissi", email: e("youssef"), phone: "+212 661 000 111", propertyId: pid(2), status: "CONTACTED", note: "Called Monday. Serious buyer, cash. Viewing booked Saturday 11am.", message: "Salam, je souhaite plus d'informations sur le riad et son titre foncier.", createdAt: ago(3) },
      { name: "Sara Lindqvist", email: e("sara"), budget: "€2–3M", propertyId: pid(3), status: "QUALIFIED", note: "Pre-approved by her bank. Wants Hivernage only. Send 2 more apartments.", message: "We are relocating from Stockholm next spring and need a residence with parking and a gym.", createdAt: ago(5, 3) },
      { name: "Marco Bellini", email: e("marco"), phone: "+39 333 123 4567", status: "CLOSED", note: "Bought elsewhere. Keep for newsletter.", message: "Do you manage rentals after purchase?", createdAt: ago(9) },
    ],
  });

  await prisma.consultationRequest.createMany({
    data: [
      { name: "Nadia Benkirane", email: e("nadia"), phone: "+212 662 222 333", date: new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10), time: "morning", message: "I want advice on buying my first property in Marrakech as a Moroccan resident abroad.", status: "NEW", createdAt: ago(0, 1) },
      { name: "Oliver Grant", email: e("oliver"), date: new Date(Date.now() + 6 * 86_400_000).toISOString().slice(0, 10), time: "afternoon", status: "NEW", createdAt: ago(2, 4) },
      { name: "Léa Moreau", email: e("lea"), phone: "+33 7 98 76 54 32", time: "evening", message: "Prefer a video call. We are comparing Palmeraie and Ourika.", status: "CONTACTED", note: "Video call set for Thursday 18:30 on WhatsApp.", createdAt: ago(4) },
      { name: "Karim Alaoui", email: e("karim"), status: "CLOSED", note: "Did the call, sent the brochure.", createdAt: ago(11) },
    ],
  });

  await prisma.propertyRequest.createMany({
    data: [
      { name: "Hannah Becker", email: e("hannah"), phone: "+49 170 1234567", listingType: "RENT", propertyType: "VILLA", city: "Palmeraie", bedrooms: 4, minBudget: BigInt(4000), maxBudget: BigInt(7000), notes: "Pool essential. Pets welcome (2 cats). Quiet street, 12 months.", status: "NEW", createdAt: ago(0, 6) },
      { name: "Rashid Al Mansoori", email: e("rashid"), listingType: "SALE", propertyType: "ESTATE", city: "Ourika", bedrooms: 6, minBudget: BigInt(8000000), maxBudget: BigInt(15000000), notes: "Large land, olive grove if possible. Off-market preferred.", status: "CONTACTED", note: "Showed Domaine Palmeraie. Wants something with more land.", createdAt: ago(2) },
      { name: "Chloé Martin", email: e("chloe"), listingType: "SALE", propertyType: "RIAD", city: "Medina", bedrooms: 5, maxBudget: BigInt(2500000), notes: "Guesthouse project: needs courtyard and rooftop.", status: "NEW", createdAt: ago(3, 2) },
      { name: "David Cohen", email: e("david"), listingType: "RENT", city: "Gueliz", bedrooms: 2, maxBudget: BigInt(2000), status: "CLOSED", createdAt: ago(8) },
    ],
  });

  await prisma.listingSubmission.createMany({
    data: [
      { name: "Fatima Zahra Tazi", email: e("fatima"), phone: "+212 661 555 888", propertyType: "VILLA", listingType: "SALE", city: "Palmeraie", images: JSON.stringify([img("photo-1613490493576-7fde63acd811"), img("photo-1600596542815-ffad4c1539a9")]), status: "NEW", createdAt: ago(0, 3) },
      { name: "Pierre Dubois", email: e("pierre"), phone: "+33 6 55 44 33 22", propertyType: "RIAD", listingType: "RENT", city: "Medina", images: JSON.stringify([img("photo-1568605114967-8130f3a36994")]), status: "NEW", createdAt: ago(1) },
      { name: "Mehdi Chraibi", email: e("mehdi"), phone: "+212 600 123 456", propertyType: "RESIDENCE", listingType: "SALE", city: "Hivernage", images: JSON.stringify([img("photo-1600210492486-724fe5c67fb0"), img("photo-1512917774080-9991f1c4c750"), img("photo-1600585154340-be6161a56a0c")]), status: "CONTACTED", note: "Owner asking €1.8M, we think €1.55M is realistic. Call back Friday.", createdAt: ago(4) },
      { name: "Isabelle Roux", email: e("isabelle"), phone: "+33 6 11 22 33 44", propertyType: "PENTHOUSE", listingType: "SALE", city: "Gueliz", images: JSON.stringify([img("photo-1545324418-cc1a3fa10c00")]), status: "DECLINED", note: "Too small and no title deed.", createdAt: ago(7) },
    ],
  });

  const names = ["lucas", "emma", "noah", "mina", "omar", "julia", "ali", "sofia", "tom", "yasmine", "leo", "nora"];
  await prisma.newsletterSignup.createMany({ data: names.map((n, i) => ({ email: e(n), createdAt: ago(i * 1.1) })) });

  console.log("Demo data added: 5 inquiries, 4 consultations, 4 requests, 4 seller submissions, 12 subscribers.");
  console.log("Remove it any time with: npx tsx scripts/seed-demo.ts --clear");
}

main().finally(() => prisma.$disconnect());
