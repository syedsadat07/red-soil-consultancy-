import type { Metadata } from "next";
import { BuyerNote, BuyingRoute, PropertyHero, PropertyKinds } from "@/components/PropertySections";
import { FinalCta } from "@/components/Sections";
import { Breadcrumbs, ServiceData } from "@/components/StructuredData";
import { pageMeta } from "@/lib/seo";

const PAGE = {
  title: "Buy Property in Bengaluru: Homes, Commercial & Land",
  description: "Looking to buy a flat, villa, commercial space or plot in Bengaluru? Share your area and budget, and Red Soil connects you with suitable property professionals.",
  path: "/real-estate",
};
export const metadata: Metadata = pageMeta(PAGE);

export default function RealEstate() {
  return (
    <>
      <Breadcrumbs trail={[["Real Estate", PAGE.path]]} />
      <ServiceData name="Property buying assistance" description={PAGE.description} path={PAGE.path} />
      <PropertyHero
        title="Buy property in Bengaluru, starting with one conversation"
        intro="Tell us the area, budget and kind of property you want. We help you connect with professionals who can show suitable options."
      />
      <PropertyKinds />
      <BuyerNote />
      <BuyingRoute />
      <FinalCta service="buy-property" />
    </>
  );
}
