import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { ehVoz, VOZ_PADRAO, vozPara, VOZES } from "./vozes";

it("a voz nova do Anúbis (id duat) é a padrão, e a antiga saiu", () => {
  expect(VOZ_PADRAO).toBe("duat");
  expect(VOZES.find((v) => v.id === "duat")?.nome).toBe("Anúbis");
  expect(ehVoz("anubis")).toBe(false);
  expect(vozPara("duat", "en")).toBe("osiris");
});
it("as outras vozes ficam como estavam", () => {
  expect(VOZES.map((v) => v.id)).toEqual(["duat", "toth", "isis", "isis5d", "osiris", "maat"]);
});
it("a tela e o motor conhecem as mesmas vozes, e cada uma tem a sua amostra", () => {
  const motor = readFileSync("voz/servidor.py", "utf8");
  const doMotor = [...motor.slice(motor.indexOf("VOZES = {"), motor.indexOf("PADRAO")).matchAll(/^ {4}"(\w+)":/gm)].map((m) => m[1]);
  expect(doMotor).toEqual(VOZES.map((v) => v.id));
  expect(motor).toContain(`PADRAO = "${VOZ_PADRAO}"`);
  expect(readdirSync("public/vozes").sort()).toEqual(VOZES.map((v) => `${v.id}.mp3`).sort());
  for (const v of VOZES) expect(existsSync(`public/vozes/${v.id}.mp3`)).toBe(true);
});
it("nada mais aponta para o modelo antigo", () => {
  for (const f of ["voz/modelos.txt", "voz/LICENCAS.md", "voz/requirements.txt", "voz/servidor.py"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/faber|piper/i);
});
