import { PaginaDaTerra } from "@/components/ressonancia/PaginaDaTerra";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "O coração da Terra" };

export default async function Ressonancia() {
  await exigirMembro();
  return <PaginaDaTerra livros="/biblioteca" />;
}
