export const EVENTO_INSTALAR = "anubis:instalar";

/**
 * Vai no <head>, antes do React: o navegador oferece a instalação uma vez por carga da página, e pode ser cedo demais para
 * um efeito ouvir. Segura a oferta (nada aparece sozinho na tela) para o fim do rito ou para /instalar.
 */
export const ROTEIRO_INSTALAR = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__anubisInstalar=e;dispatchEvent(new Event("${EVENTO_INSTALAR}"))});addEventListener("appinstalled",function(){window.__anubisInstalar=null;window.__anubisInstalado=true;dispatchEvent(new Event("${EVENTO_INSTALAR}"))});`;
