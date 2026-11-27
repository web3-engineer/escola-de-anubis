# Credenciais e recuperação — plano de implementação

> Para Claude: usar `superpowers:executing-plans` se disponível. Ler primeiro [índice](2026-11-27-lancamento-indice.md) e [acesso](2026-11-27-lancamento-01-acesso.md).

**Objetivo:** fortalecer senhas, acesso administrativo e recuperação mantendo codinome e senha, sem conta Google e sem depender de e-mail de verdade.

**Arquitetura:** Supabase Auth permanece responsável pela autenticação; critérios críticos são impostos no servidor/provedor. Códigos de recuperação são secretos aleatórios de uso único, armazenados como verificador seguro e consumidos atomicamente.

**Tecnologias:** Supabase Auth, Next.js server actions, PostgreSQL/RLS e Vitest. **Especificação:** índice e requisitos abaixo.

**Foco de revisão:** membro antigo com senha curta; ataque distribuído; código repetido simultaneamente; sessão roubada tentando mudar senha; perda de todos os códigos.

## Tarefa 1 — Política de senha e troca

**Arquivos:** `lib/rito/credencial.ts`, `app/rito/acoes.ts`, `components/perfil/TrocarSenha.tsx`, configurações de Auth e testes de credencial.

- [ ] Confirmar opções e limitações reais da versão de Supabase Auth implantada, incluindo limites de comprimento/bytes, como exigir senha atual no backend e como proteger chamadas diretas à API. A auditoria anterior observou mínimo de 6 no provedor e 8 na interface; reconfirmar.
- [ ] Definir e documentar política única com mínimo de 12 caracteres para novas senhas, permitindo frases-senha sem exigir composição arbitrária; respeitar limite real do provedor. Verificar rejeição de senhas comuns/comprometidas se disponível, sem transmitir senha a serviços não autorizados.
- [ ] Escrever testes para criação, troca e chamadas diretas ao provedor: senha curta recusada, frase válida aceita, troca com senha atual errada recusada e senha atual correta aceita. Não quebrar o login de membros já existentes com senha antiga; oferecer troca gradual.
- [ ] Aplicar política também no provedor/servidor e exigir verificação da senha atual no backend. Validar a compatibilidade com o SDK antes de ativar configurações. Endereços internos `.invalid` não recebem e-mail: não ativar mecanismo que dependa de nonce enviado a esse endereço sem fluxo alternativo funcional.

## Tarefa 2 — Códigos de recuperação

**Arquivos:** nova migration, módulo de recuperação em `lib/`, telas de conta e recuperação em `app/`/`components/`, testes em Vitest e pgTAP.

- [ ] Desenhar o fluxo completo com 8–10 códigos gerados por fonte criptográfica, exibidos uma única vez; documentar instruções claras para guardar e renovar. Nunca registrar nem armazenar códigos em texto puro.
- [ ] Definir verificador resistente a vazamentos, com salt/hash apropriados, política de rotação e armazenamento protegido por RLS; nunca expor dados de outros membros. Tornar o consumo atômico para impedir dois usos simultâneos; testar concorrência e revogação dos antigos ao renovar.
- [ ] Implementar recuperação de codinome + código + nova senha com respostas neutras, limite de tentativas e proteção contra enumeração/força bruta. Provar com testes que código inválido, usado, revogado ou de outro usuário falha; nenhum código pode ser gasto sem que o fluxo de troca seja concluído com segurança.
- [ ] Garantir que redefinir a senha invalide ou revogue sessões antigas conforme as capacidades do provedor; testar com duas sessões. Se houver limitações, documentar e bloquear o aceite até uma solução adequada.
- [ ] Definir caminho para contas existentes gerarem códigos e deixar explícito que, sem códigos, a recuperação manual depende de procedimento de identidade aprovado pelo responsável. Não presumir que um administrador possa identificar uma pessoa só pelo codinome.

## Tarefa 3 — Proteção administrativa e abuso

**Arquivos:** `lib/admin/acoes.ts`, `app/(app)/admin/`, `app/rito/acoes.ts`, telas de login, configurações de Auth e testes.

- [ ] Avaliar MFA para administradores via TOTP ou passkey compatível, sem conta Google; impor o nível de autenticação no servidor e nas ações administrativas, não apenas na tela. Criar plano de migração dos admins e recuperação segura para perda de fator antes de impor a regra.
- [ ] Substituir ou restringir a geração administrativa de senha provisória: exigir identidade verificada por processo aprovado, autenticação forte do admin, auditoria sem segredos e credencial de curta duração/uso único com troca obrigatória. Não afirmar que senhas provisórias expiram enquanto isso não estiver implementado e testado.
- [ ] Aplicar limites efetivos a login, criação de contas e recuperação, incluindo proteção por conta e IP e cenários distribuídos quando viável; considerar bypass de chamadas diretas ao Supabase e operação atrás de proxy. Evitar bloqueio permanente que permita negação de serviço. Adicionar desafios automatizados se necessários.
- [ ] Preservar a escolha de cadastro aberto ou por convite até decisão do produto; validar que ambos os modos são protegidos. Documentar limites e verificações de configuração em homologação.

**Aceite:** contas antigas continuam entrando; senha nova é validada no backend; recuperação e uso único são demonstrados; admin e ações sensíveis têm proteção verificável. Segredos nunca aparecem em logs ou testes. Não alterar produção nesta etapa sem autorização vigente.
