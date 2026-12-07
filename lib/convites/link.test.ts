import { expect, it } from "vitest";
import { linkDoConvite } from "./link";

it("monta o link da etapa do convite com o código", () => {
  expect(linkDoConvite("https://x.app", "ANUBIS-ABC")).toBe("https://x.app/rito/convite?codigo=ANUBIS-ABC");
});
