# Fundamentos astrológicos do Oráculo

## Escopo e fontes

A base inicial em `lib/oraculo/referenciasAstrologicas.ts` distingue fontes históricas de convenções implementadas pela Escola. Ela é deliberadamente pequena; não cobre interpretações de todos os signos, planetas e combinações. Ausência de fonte não é licença para inventar uma citação. A associação de trígono e sextil à harmonia e de quadratura e oposição à desarmonia é apresentada por Ptolomeu, *Tetrabiblos*, I.13, em relação aos signos. Não se deve atribuir à obra interpretações psicológicas modernas ou os orbes deste produto. A referência da NASA distingue a prática da astronomia da astrologia; não fundamenta interpretações individuais.

As descrições das fontes foram conferidas contra as páginas indicadas. **Revisão por astrólogo ou historiador especializado ainda não foi realizada**; nenhuma entrada deve ser descrita como aprovada por especialista. Ao ampliar a base, registrar obra, autor, edição, trecho/localização, URL, tradição e limites, e fazer revisão especializada antes de apresentá-la como validada. Não atribuir a uma tradição interpretações editoriais próprias.

## Cálculos

O mapa usa longitudes tropicais geocêntricas, nodo médio e casas Placidus ou iguais em altas latitudes. Os aspectos natais principais são calculados entre os dez corpos, com orbes definidos pela Escola: 6° para conjunção, quadratura, trígono e oposição; 4° para sextil. Estes orbes são convenções e não são atribuídos a Ptolomeu. O raio dominante também é uma regra própria, inspirada na astrologia esotérica, não uma medição astronômica.

Sem hora de nascimento, o mapa usa meio-dia local. O Oráculo recebe os signos como aproximações, omite graus, casas, movimento e aspectos natais precisos e deve indicar que a Lua pode mudar de signo. Trânsitos natais precisos são omitidos. A fase e o signo da Lua atual permanecem disponíveis porque não dependem da hora de nascimento. Registros de tiragens anteriores com trânsitos calculados antes desta regra são filtrados no contexto do Oráculo para mapas sem hora conhecida.

O céu atual calcula apenas o trânsito mais exato entre seis corpos e Sol, Lua ou Ascendente natais. O céu salvo numa tiragem corresponde ao instante da tiragem, não necessariamente ao instante da consulta. Não interpretar a ausência de trânsito selecionado como ausência de todos os trânsitos.

## Verificação e limites

Os mapas de referência em `lib/astro/__fixtures__/mapas.json` são gerados pelo script `scripts/fixtures-astro.py` usando a Swiss Ephemeris com Moshier, e comparados com o cálculo do app nos testes. O pacote usado para gerar referências não é incluído no aplicativo. São exemplos finitos e tolerâncias dos testes, não uma garantia geral de precisão. Para mudanças de algoritmo, ampliar amostras de fusos, horários de verão, latitudes e posições perto de fronteiras; avaliar discrepâncias e comportamento com hora desconhecida.

Os testes do Oráculo usam um cliente simulado e verificam construção de contexto, ferramentas e filtros de links; eles não medem fidelidade factual das respostas de um modelo real. Avaliação de qualidade requer amostras reais, revisão humana das fontes e checagem de posições, aspectos e incertezas. Nunca registrar dados pessoais nem credenciais em fixtures de avaliação.
