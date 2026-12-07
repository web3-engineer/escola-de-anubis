/** Link que o membro manda: abre a etapa "O convite" do rito com o código preenchido. */
export const linkDoConvite = (origem: string, codigo: string) => `${origem}/rito/convite?codigo=${encodeURIComponent(codigo)}`;
