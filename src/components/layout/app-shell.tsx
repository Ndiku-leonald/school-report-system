import Image from "next/image";
import type { ReactNode } from "react";

import campus from "../../../public/images/school/campus.webp";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import type { NavigationItem } from "@/types/navigation";

type AppShellProps = {
  children: ReactNode;
  navigation: NavigationItem[];
  schoolName: string;
  section: string;
  staffName: string;
  roleLabel?: string;
};

export function AppShell({
  children,
  navigation,
  schoolName,
  section,
  staffName,
  roleLabel,
}: AppShellProps) {
  return (
    <div className="bg-background relative isolate min-h-[100dvh] lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <Image
          src={campus}
          alt=""
          fill
          sizes="100vw"
          quality={40}
          className="scale-110 object-cover opacity-30 blur-2xl"
        />
        <div className="from-background/70 via-background/85 to-background absolute inset-0 bg-gradient-to-br" />
        <div className="bg-brand-gold/20 absolute -top-40 right-0 size-[28rem] rounded-full blur-3xl" />
      </div>
      <Sidebar navigation={navigation} section={section} />
      <div className="min-w-0">
        <Topbar
          schoolName={schoolName}
          section={section}
          staffName={staffName}
          roleLabel={roleLabel}
        />
        <main className="mx-auto w-full max-w-[1400px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
