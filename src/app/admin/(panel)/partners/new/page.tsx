import { PartnerForm } from "@/components/admin/PartnerForm";
import { Title } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";

export default async function NewPartner() {
  await requireUser("partners");
  return (
    <>
      <Title>Add a partner</Title>
      <PartnerForm />
    </>
  );
}
