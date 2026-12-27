import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { PostVisto } from "@/lib/forum/tipos";
import { Post } from "./Post";

vi.mock("@/lib/forum/acoes", () => ({ ressoar: async () => ({ ok: true }), alterarTemas: async () => ({}), apagarPost: async () => ({}), lerComentarios: async () => [], comentar: async () => ({}), apagarComentario: async () => ({}) }));
vi.mock("next/link", () => ({ default: ({ children, href, ...props }: { children: ReactNode; href: string }) => createElement("a", { href, ...props }, children) }));
const post: PostVisto = { id: "post", autor: { id: "autor", nome_exibicao: "Cris", avatar_url: null, bio: "Estudante de mitologia" }, espaco: "forum", tipo: "pergunta", temas: ["egito", "tarot"], texto: "O que aprendemos com os símbolos?", caderno: null, ocorrido_em: null, local_texto: null, criado_em: "2026-12-01T12:00:00.000Z", pecas: [], audio: null, fontes: [], ressoa: 2, euRessoei: false, comentarios: 1, meu: false };
it("mostra a bio, os temas reais e as ações junto à publicação", () => {
  const html = renderToStaticMarkup(createElement(Post, { p: post, aoApagar: () => {} }));
  expect(html).toContain("Estudante de mitologia");
  expect(html).toContain("Egito antigo");
  expect(html).toContain('/forum?tema=egito');
  expect(html).toContain("O que aprendemos com os símbolos?");
  expect(html).toContain("Ressoar");
  expect(html).toContain("1 comentário");
});
it("não inventa bio nem temas para publicações antigas", () => {
  const html = renderToStaticMarkup(createElement(Post, { p: { ...post, autor: { ...post.autor, bio: null }, temas: [] }, aoApagar: () => {} }));
  expect(html).not.toContain("Estudante de mitologia");
  expect(html).not.toContain("Egito antigo");
});
it("preserva o lugar, as fontes e as imagens da publicação", () => {
  const html = renderToStaticMarkup(createElement(Post, { p: { ...post, local_texto: "Baturité", fontes: [{ titulo: "Artigo", veiculo: "Arquivo", url: "https://example.org/artigo" }], pecas: [{ tipo: "foto", url: "/foto.jpg", proporcao: 1 }] }, aoApagar: () => {} }));
  expect(html).toContain("Baturité");
  expect(html).toContain("Arquivo");
  expect(html).toContain("/foto.jpg");
});
