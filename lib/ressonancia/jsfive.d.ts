declare module "jsfive" {
  export class File {
    constructor(dados: ArrayBuffer, nome?: string);
    get(caminho: string): { value: ArrayLike<number>; shape: number[] };
  }
}
