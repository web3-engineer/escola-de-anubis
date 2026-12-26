# Salas de aula

O feed das salas é separado do fórum. A migração `20270104000000_salas_de_aula.sql` cria salas, matrículas, publicações e respostas, com acesso protegido por RLS. Participantes matriculados publicam recados, anotações ou um arquivo de até 10 MB e podem responder aos colegas. Arquivos ficam em armazenamento privado e o download confere o acesso à turma. Contas suspensas não têm acesso.

A migração cria a turma da Cristine para a conta `cristine.batista`. A professora pode adicionar alunos pelo codinome na página da turma. Outros professores e turmas ainda precisam ser configurados por um administrador do banco.

A lousa pode ser aberta pela sala de aula ou durante a live, pela professora e por convidados que estejam no palco. Ela usa uma faixa de compartilhamento de tela do LiveKit, com desenho, texto e imagens de slides. Fechar a lousa encerra essa faixa. A função depende de `captureStream` no navegador e da configuração existente do LiveKit. Uma apresentação em PDF ou PowerPoint pode ser aberta pelo compartilhamento de tela do dispositivo.

As novas lives da Cristine são restritas aos participantes matriculados na turma. O banco atribui a turma e impede a gravação, evitando publicação no fórum. Os avisos são enviados aos membros da turma. As demais lives continuam seguindo as regras da comunidade.
