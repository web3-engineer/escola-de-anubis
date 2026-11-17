import { Navegacao } from "@/components/nav/Navegacao";
import { exigirMembro } from "@/lib/sessao";

export default async function LayoutMembro({ children }: LayoutProps<"/">) {
  await exigirMembro();
  return (
    <div className="relative z-10 min-h-dvh md:pl-56">
      <Navegacao />
      <main className="mx-auto w-full max-w-3xl px-5 pt-10 pb-28 md:px-10 md:pb-16">{children}</main>
    </div>
  );
}
