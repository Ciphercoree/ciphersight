import type { Metadata } from "next";
import { ToolHeader } from "@/components/lab/ToolHeader";
import { PasswordLab } from "@/components/lab/PasswordLab";

export const metadata: Metadata = {
  title: "Password Lab: check breaches privately",
  description:
    "Check whether a password appears in known data breaches without revealing it, using k-anonymity. See a realistic crack-time estimate and generate strong passphrases.",
  alternates: { canonical: "/lab/password" },
};

export default function PasswordPage() {
  return (
    <>
      <ToolHeader index="01" title="Password" italic="Lab">
        Test a password against hundreds of millions of real passwords exposed in data breaches. It&apos;s hashed in your browser,
        and only a 5-character fragment of the hash ever leaves your device.
      </ToolHeader>
      <PasswordLab />
    </>
  );
}
