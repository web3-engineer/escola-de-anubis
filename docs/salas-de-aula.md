# Salas de aula

O feed das salas é separado do fórum. A migração `20270104000000_salas_de_aula.sql` cria salas, matrículas, publicações e respostas, com acesso protegido por RLS. Professores matriculados publicam; todos os participantes matriculados respondem. Contas suspensas não têm acesso.

A migração cria a turma da Cristine para a conta `cristine.batista`. A professora pode adicionar alunos pelo codinome na página da turma. Outros professores e turmas ainda precisam ser configurados por um administrador do banco.

A lousa foi adicionada às lives existentes. Ela usa uma faixa de compartilhamento de tela do LiveKit, com desenho, texto e imagens de slides. Fechar a lousa encerra essa faixa. A função depende de `captureStream` no navegador e da configuração existente do LiveKit. Uma apresentação em PDF ou PowerPoint pode ser aberta pelo compartilhamento de tela do dispositivo.

**As lives existentes continuam abertas aos membros conforme as regras atuais; não são restritas às matrículas das salas.** Não anuncie uma live como privada até implementar a autorização por turma em todos os caminhos de entrada, dados e gravação. A lousa é um recurso da live existente, não uma live privada de turma. A gravação atual pode ser publicada no fórum conforme a configuração da live.
