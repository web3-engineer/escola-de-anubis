export type Produto = {
  id: string;
  nome: string;
  categoria: string;
  descricao: string;
  afiliado: string;
  imagem: string | null;
  galeria?: string[];
};

/** Apenas anúncios identificados, com os links originais de afiliado. */
export const PRODUTOS: Produto[] = [
  {
    "id": "23693612773",
    "nome": "Kit de gráficos de radiestesia",
    "categoria": "Radiestesia",
    "descricao": "Gráficos em MDF de 20 × 20 cm, com seleção de modelos no anúncio.",
    "afiliado": "https://s.shopee.com.br/9AQRzfMDCm",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820ls-mr30cjumvzlzfe@resize_w900_nl.webp"
  },
  {
    "id": "21197460831",
    "nome": "Baú de mensagens Madame Nova Era",
    "categoria": "Oráculos",
    "descricao": "Caixa com mensagens para momentos de reflexão.",
    "afiliado": "https://s.shopee.com.br/20xHScjv5d",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-820lv-mqxby7urb2fb05@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134201-820lv-mqxby7urb2fb05@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81z1k-mg319rj8qih375@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81z1k-mg319rj8marr68@resize_w900_nl.webp"
    ]
  },
  {
    "id": "22198332961",
    "nome": "Kit de incensos Nirvana e porta-incenso coruja",
    "categoria": "Incensos",
    "descricao": "Três aromas de incenso e um porta-incenso com coruja e lua.",
    "afiliado": "https://s.shopee.com.br/AKcPNzqzdx",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820m9-mtqv63oocg0072@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820m9-mtqv63oocg0072@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820ln-mtqv63oodukgb8@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820mb-mtqv63oof94w9a@resize_w900_nl.webp"
    ]
  },
  {
    "id": "45404703600",
    "nome": "Incenso Nirvana Premium natural",
    "categoria": "Incensos",
    "descricao": "Incenso artesanal da linha Nirvana Premium.",
    "afiliado": "https://s.shopee.com.br/20xHSkGI2q",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-82623-mjht302g42yrd3@resize_w900_nl.webp"
  },
  {
    "id": "22094554793",
    "nome": "Cogumelo funcional em cápsulas",
    "categoria": "Bem-estar",
    "descricao": "Frasco com 120 cápsulas de 500 mg, conforme o anúncio.",
    "afiliado": "https://s.shopee.com.br/2La7rf7gn7",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-82596-mfvfiplllgjx42@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/sg-11134201-82596-mfvfiplllgjx42@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/sg-11134201-8259n-mfvfiqycoow894@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/sg-11134201-82586-mfvfishkwpal89@resize_w900_nl.webp"
    ]
  },
  {
    "id": "23099339040",
    "nome": "Blend de ervas Kumbaya",
    "categoria": "Ervas e chás",
    "descricao": "Mix artesanal de ervas para chá, embalagem de 25 g.",
    "afiliado": "https://s.shopee.com.br/3LSf3beiI9",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81zu6-mkxzto60u39eb9@resize_w900_nl.webp"
  },
  {
    "id": "58252349049",
    "nome": "Kit de chás: hibisco, sene e chá verde",
    "categoria": "Ervas e chás",
    "descricao": "Kit com três chás, 100 g de cada, conforme o anúncio.",
    "afiliado": "https://s.shopee.com.br/3B9ErMiXkF",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81z1k-milfckt4q87a15@resize_w900_nl.webp"
  },
  {
    "id": "58207413960",
    "nome": "Hortelã triturada Natunutri",
    "categoria": "Ervas e chás",
    "descricao": "Erva triturada para chá; confira as opções de peso no anúncio.",
    "afiliado": "https://s.shopee.com.br/9zzYzyytzz",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820lk-mnjd4nbdircw60@resize_w900_nl.webp"
  },
  {
    "id": "57310461074",
    "nome": "Lavanda seca a granel",
    "categoria": "Ervas e chás",
    "descricao": "Alfazema para chá, embalagem de 500 g.",
    "afiliado": "https://s.shopee.com.br/1qdrH1krPs",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-822y0-mo7gs6s3m8lhe2@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/sg-11134201-822y0-mo7gs6s3m8lhe2@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/sg-11134201-822wy-mo7gs5xy1og69d@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/sg-11134201-822x5-mo7gs55b51xe79@resize_w900_nl.webp"
    ]
  },
  {
    "id": "58264914547",
    "nome": "Incensos Vila Zen Linha Mística",
    "categoria": "Incensos",
    "descricao": "Incensos em varetas da Linha Mística; confira as opções no anúncio.",
    "afiliado": "https://s.shopee.com.br/1CD5n1o7U",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820m3-muaqe0syh3wi48@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820m3-muaqe0syh3wi48@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820ld-muaqe0sybhmqf8@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820lc-muaqe0swvjep51@resize_w900_nl.webp"
    ]
  },
  {
    "id": "58211821453",
    "nome": "Velas aromáticas em pacote com 8",
    "categoria": "Velas",
    "descricao": "Velas aromáticas com diferentes opções de fragrância no anúncio.",
    "afiliado": "https://s.shopee.com.br/2qWOT4xJrT",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820l8-msg17iihryf9c5@resize_w900_nl.webp"
  },
  {
    "id": "58262923011",
    "nome": "Velas de Palo Santo",
    "categoria": "Velas",
    "descricao": "Pacote com oito velas aromáticas com extrato natural.",
    "afiliado": "https://s.shopee.com.br/1qdrHHinUn",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820m2-mpfjps976scj57@resize_w900_nl.webp"
  },
  {
    "id": "58217184045",
    "nome": "Velas aromáticas de mirra",
    "categoria": "Velas",
    "descricao": "Pacote com oito velas aromáticas para ambientes.",
    "afiliado": "https://s.shopee.com.br/7VIE1kM0pO",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820li-msg3xycy50jr75@resize_w900_nl.webp"
  },
  {
    "id": "58266244485",
    "nome": "Vela aromática de jasmim",
    "categoria": "Velas",
    "descricao": "Vela de 280 g, disponível em opções de uma a seis unidades.",
    "afiliado": "https://s.shopee.com.br/6fj72GoN5v",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820lb-mrw4r5l84umdf3@resize_w900_nl.webp"
  },
  {
    "id": "22198731911",
    "nome": "Banho de ervas Anjo de Guarda",
    "categoria": "Ervas e chás",
    "descricao": "Banho de ervas de 45 g, com opções de quantidade no anúncio.",
    "afiliado": "https://s.shopee.com.br/8AXup9s9Ed",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820lo-mqnkywwr8h6qef@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820lo-mqnkywwr8h6qef@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820lz-mqnkywwqt0xu98@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820lo-mqnkywwpy4g27a@resize_w900_nl.webp"
    ]
  },
  {
    "id": "23194211254",
    "nome": "Banho de ervas Maria Padilha",
    "categoria": "Ervas e chás",
    "descricao": "Banho de ervas de 45 g, com opções de quantidade no anúncio.",
    "afiliado": "https://s.shopee.com.br/3Vm5GdDVse",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820m9-mp08l5r4uebpbe@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820m9-mp08l5r4uebpbe@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820ln-mp08l5mo5zph38@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820lb-mp08l5nqll37fa@resize_w900_nl.webp"
    ]
  },
  {
    "id": "22098731863",
    "nome": "Banho de ervas Paulada na Inveja",
    "categoria": "Ervas e chás",
    "descricao": "Banho de ervas de 45 g, com opções de quantidade no anúncio.",
    "afiliado": "https://s.shopee.com.br/5qA02yh13V",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820lr-mqm7w90besqqb1@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820lr-mqm7w90besqqb1@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820ls-mqm7w90bltky03@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820m6-mqm7w90bn85efd@resize_w900_nl.webp"
    ]
  },
  {
    "id": "22094694595",
    "nome": "Anil Wagi 500 ml",
    "categoria": "Bem-estar",
    "descricao": "Frasco de anil Wagi de 500 ml.",
    "afiliado": "https://s.shopee.com.br/gRttYGfUc",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820ly-mrjgc3n52ps694@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820ly-mrjgc3n52ps694@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820li-mrjgc3n544cm05@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820l5-mrjgc3myejgnf0@resize_w900_nl.webp"
    ]
  },
  {
    "id": "23299551870",
    "nome": "Banho de Oxum",
    "categoria": "Ervas e chás",
    "descricao": "Banho de ervas de 45 g.",
    "afiliado": "https://s.shopee.com.br/7KynpvJKPB",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820m3-msfx5kpgzqbq2a@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820m3-msfx5kpgzqbq2a@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/sg-11134201-825ad-mq3to9mv2n0i05@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/sg-11134201-8259u-mq3to9mqmia6f6@resize_w900_nl.webp"
    ]
  },
  {
    "id": "22494653645",
    "nome": "Kit de alfazema, 2 unidades",
    "categoria": "Bem-estar",
    "descricao": "Kit de alfazema com duas unidades, conforme opções do anúncio.",
    "afiliado": "https://s.shopee.com.br/1CD6UxAFc",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820l7-mrz7dk9l0rgnb1@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820l7-mrz7dk9l0rgnb1@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820lg-mrz7dk9l4z5zd5@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820lz-mrz7dk9l6dqfed@resize_w900_nl.webp"
    ]
  },
  {
    "id": "58257165276",
    "nome": "Alfazema e água de flor de laranjeira",
    "categoria": "Bem-estar",
    "descricao": "Kit com alfazema e água de flor de laranjeira, de 1 litro cada.",
    "afiliado": "https://s.shopee.com.br/6VPgqUosJI",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820l4-msyb6woh924l9c@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820l4-msyb6woh924l9c@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820lx-mrz7dk9nh98kf0@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820m4-mrz7dk9kpix377@resize_w900_nl.webp"
    ]
  },
  {
    "id": "23694883352",
    "nome": "Banho de sal preto",
    "categoria": "Bem-estar",
    "descricao": "Banho de sal preto em embalagem de 300 g.",
    "afiliado": "https://s.shopee.com.br/3g5VTTqPic",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820m5-msbi5kogfk7b3f@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-820m5-msbi5kogfk7b3f@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820lh-msbi5kobcydi56@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-820mg-msbi5ko7japxfa@resize_w900_nl.webp"
    ]
  },
  {
    "id": "58255310764",
    "nome": "Extrato de cúrcuma Cog Cogumelos",
    "categoria": "Bem-estar",
    "descricao": "Extrato de cúrcuma em frasco de 30 ml.",
    "afiliado": "https://s.shopee.com.br/1W10tq7IUn",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81zte-mksg8c8g74sge5@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-81zte-mksg8c8g74sge5@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81zui-mksg8c8g5q8017@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81ztd-mkshz3ss969t33@resize_w900_nl.webp"
    ]
  },
  {
    "id": "58255310514",
    "nome": "Extrato de melissa Cog Cogumelos",
    "categoria": "Bem-estar",
    "descricao": "Extrato de melissa em frasco de 30 ml.",
    "afiliado": "https://s.shopee.com.br/1BOAVKoYHX",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820lb-msk35squdc0710@resize_w900_nl.webp"
  },
  {
    "id": "58255310159",
    "nome": "Extrato de maracujá Cog Cogumelos",
    "categoria": "Bem-estar",
    "descricao": "Extrato de maracujá em frasco de 30 ml.",
    "afiliado": "https://s.shopee.com.br/3LSf5MaHQn",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81zu9-mksg8c8a87wj5b@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-81zu9-mksg8c8a87wj5b@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81zu3-mksg8c8fypds73@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81zu9-mkshz3swjoqq3b@resize_w900_nl.webp"
    ]
  },
  {
    "id": "58255308221",
    "nome": "Extrato de gengibre Cog Cogumelos",
    "categoria": "Bem-estar",
    "descricao": "Extrato de gengibre em frasco de 30 ml.",
    "afiliado": "https://s.shopee.com.br/2VtY5vB2ir",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81ztr-mksg8c8gcr28fd@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-81ztr-mksg8c8gcr28fd@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81zti-mksg8c8gbchs8c@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81zu0-mkshz3ss6d4x0e@resize_w900_nl.webp"
    ]
  },
  {
    "id": "23393666540",
    "nome": "Athame egípcio com Ankh",
    "categoria": "Rituais",
    "descricao": "Punhal ritualístico de metal com cruz Ankh.",
    "afiliado": "https://s.shopee.com.br/5AuJHI1xmJ",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-7r98o-m5x7gakdbszp5e@resize_w900_nl.webp"
  },
  {
    "id": "11023057786",
    "nome": "Baralho Cigana da Sorte com manual",
    "categoria": "Oráculos",
    "descricao": "Baralho com 36 cartas e manual. Consulte a disponibilidade no anúncio.",
    "afiliado": "https://s.shopee.com.br/70LxT2Phd2",
    "imagem": "https://down-br.img.susercontent.com/file/e9e003ce5b62f9d1b710bfb12ff9d0f1@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/e9e003ce5b62f9d1b710bfb12ff9d0f1@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/81e89e83f7f4f1bef3936610ac065ded@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-7qukw-lh0vbbge0q7q75@resize_w900_nl.webp"
    ]
  },
  {
    "id": "22894021316",
    "nome": "Pentáculo de altar prateado",
    "categoria": "Rituais",
    "descricao": "Pentáculo de altar em metal prateado, da Popzenn.",
    "afiliado": "https://s.shopee.com.br/50at5TzDbT",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-ma1kfb0z3mexf6@resize_w900_nl.webp"
  },
  {
    "id": "23593747147",
    "nome": "Pulseira Purple Pentagrama",
    "categoria": "Acessórios",
    "descricao": "Pulseira Purple com pentagrama.",
    "afiliado": "https://s.shopee.com.br/8KrL42fg6M",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81ztc-mjhjem8lm7ep69@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-81ztc-mjhjem8lm7ep69@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-7r98o-m6uq40622p8081@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-81z1k-meis773kd3pec1@resize_w900_nl.webp"
    ]
  },
  {
    "id": "9239015922",
    "nome": "Pulseira hematita com medalha de São Bento",
    "categoria": "Acessórios",
    "descricao": "Pulseira de hematita com medalha de São Bento.",
    "afiliado": "https://s.shopee.com.br/4LLCIk2Ufy",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-820l8-mqx7leoueyh0b9@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134201-820l8-mqx7leoueyh0b9@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-7r98o-mdux2i4zf6yo68@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-7r98o-mduwg1c4rqps89@resize_w900_nl.webp"
    ]
  },
  {
    "id": "23697422497",
    "nome": "Japamala de 108 contas com olho grego",
    "categoria": "Acessórios",
    "descricao": "Japamala tradicional de 108 contas, modelo olho grego.",
    "afiliado": "https://s.shopee.com.br/AKcPRrqlqZ",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lter7mqj4mprc8@resize_w900_nl.webp",
    "galeria": [
      "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lter7mqj4mprc8@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lter7mqj61a7c6@resize_w900_nl.webp",
      "https://down-br.img.susercontent.com/file/br-11134201-820lh-mr5pncyzt3wk64@resize_w900_nl.webp"
    ]
  },
  {
    "id": "13292983389",
    "nome": "Japamala de madeira e hematita",
    "categoria": "Acessórios",
    "descricao": "Japamala com 108 contas de madeira e pedras de hematita.",
    "afiliado": "https://s.shopee.com.br/5fqZtKTj8v",
    "imagem": "https://down-br.img.susercontent.com/file/d65dcfff2047a9a7a49e35a499605866"
  },
  {
    "id": "58201481978",
    "nome": "Japamala de madeira e olho de tigre",
    "categoria": "Acessórios",
    "descricao": "Japamala com 108 contas de madeira e pedras olho de tigre de 8 mm.",
    "afiliado": "https://s.shopee.com.br/6q2XHXwrrO",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81z1k-mhupu7lkxs01dc@resize_w900_nl.webp"
  },
  {
    "id": "58216694035",
    "nome": "Terço de São Miguel Arcanjo",
    "categoria": "Acessórios",
    "descricao": "Terço de pescoço com sete medalhas e fecho; confira os modelos no anúncio.",
    "afiliado": "https://s.shopee.com.br/4fy2hbvAqL",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-825ax-ms5vrz517chucb@resize_w900_nl.webp"
  },
  {
    "id": "58216735192",
    "nome": "Terço de pulso São Miguel Arcanjo",
    "categoria": "Acessórios",
    "descricao": "Terço de pulso em hematita com medalha de São Miguel Arcanjo.",
    "afiliado": "https://s.shopee.com.br/8fUBT2V7uK",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-8258l-ms5wc5fykop202@resize_w900_nl.webp"
  },
  {
    "id": "23094216487",
    "nome": "Águia decorativa de asas abertas",
    "categoria": "Decoração",
    "descricao": "Peça decorativa de águia, tamanho indicado de 25 × 19 cm.",
    "afiliado": "https://s.shopee.com.br/8VAlH3wwsT",
    "imagem": null
  },
  {
    "id": "18897929042",
    "nome": "Escultura decorativa de leão",
    "categoria": "Decoração",
    "descricao": "Escultura de leão para decoração.",
    "afiliado": "https://s.shopee.com.br/2La7vnvvR3",
    "imagem": null
  },
  {
    "id": "58211674817",
    "nome": "Óleo aromático concentrado de terpenos",
    "categoria": "Aromas",
    "descricao": "Óleo aromático concentrado, com opções disponíveis no anúncio.",
    "afiliado": "https://s.shopee.com.br/2qWOXEYdjh",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820lj-mouj9u81mo0544@resize_w900_nl.webp"
  },
  {
    "id": "47069789439",
    "nome": "Ferramenta de angico e jurema",
    "categoria": "Rituais",
    "descricao": "Ferramenta ritualística de angico e jurema.",
    "afiliado": "https://s.shopee.com.br/BVdMbbvO8",
    "imagem": null
  },
  {
    "id": "23894122748",
    "nome": "Escultura de deuses egípcios",
    "categoria": "Decoração",
    "descricao": "Escultura em resina com opções apresentadas no anúncio.",
    "afiliado": "https://s.shopee.com.br/50atVpPvag",
    "imagem": null
  },
  {
    "id": "23198000688",
    "nome": "Baralho de Exu com 36 cartas",
    "categoria": "Oráculos",
    "descricao": "Baralho de Exu com 36 cartas explicativas.",
    "afiliado": "https://s.shopee.com.br/2La8L9qQIx",
    "imagem": null
  },
  {
    "id": "23998687763",
    "nome": "Taças Pomba Gira",
    "categoria": "Rituais",
    "descricao": "Taças de cristal de 150 a 186 ml; modelos disponíveis no anúncio.",
    "afiliado": "https://s.shopee.com.br/8KrLUKLcDD",
    "imagem": null
  },
  {
    "id": "18399618438",
    "nome": "Colares egípcios",
    "categoria": "Acessórios",
    "descricao": "Colares com símbolos egípcios; escolha o modelo no anúncio.",
    "afiliado": "https://s.shopee.com.br/114kl53weC",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-7r98o-m5x7oey9gg4yc7@resize_w900_nl.webp"
  },
  {
    "id": "23999420370",
    "nome": "Colar Tetragrammaton em aço inox",
    "categoria": "Acessórios",
    "descricao": "Colar de aço inox com pingente de 2,5 cm.",
    "afiliado": "https://s.shopee.com.br/4B1mX5zlBW",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-81zur-mmvwcywafm6d27@resize_w900_nl.webp"
  },
  {
    "id": "22698363024",
    "nome": "Bruxaria: Nascido em Berço de Palha",
    "categoria": "Livros",
    "descricao": "Livro sobre bruxaria, magia e rituais.",
    "afiliado": "https://s.shopee.com.br/5fqaJzHhIu",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-m80ul2jmvt9te3@resize_w900_nl.webp"
  },
  {
    "id": "23594625003",
    "nome": "Coleção de livros Eliphas Lévi",
    "categoria": "Livros",
    "descricao": "Coleção com História da Magia, O Grande Arcano e Dogma e Ritual da Alta Magia.",
    "afiliado": "https://s.shopee.com.br/AAIzgLKTdY",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81z1k-mg89xj75s0skd5@resize_w900_nl.webp"
  },
  {
    "id": "58259900426",
    "nome": "Coleção Pensamentos Filosóficos",
    "categoria": "Livros",
    "descricao": "Coleção sobre estoicismo, existencialismo, racionalismo e liberalismo.",
    "afiliado": "https://s.shopee.com.br/1W11MWWd9x",
    "imagem": null
  },
  {
    "id": "22093686720",
    "nome": "O Livro da Lei — Aleister Crowley",
    "categoria": "Livros",
    "descricao": "Livro de Aleister Crowley associado à tradição de Thelema.",
    "afiliado": "https://s.shopee.com.br/6AmqvCdJxD",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81z1k-mfi67r0n2yv84b@resize_w900_nl.webp"
  },
  {
    "id": "50815357909",
    "nome": "Confissões de Santo Agostinho",
    "categoria": "Livros",
    "descricao": "Edição de luxo da obra Confissões, de Santo Agostinho.",
    "afiliado": "https://s.shopee.com.br/7KyoJTeJIW",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-82587-mrfx0szvhblu3a@resize_w900_nl.webp"
  },
  {
    "id": "44083245634",
    "nome": "A Arte da Guerra — Sun Tzu",
    "categoria": "Livros",
    "descricao": "Edição de luxo de A Arte da Guerra, de Sun Tzu.",
    "afiliado": "https://s.shopee.com.br/5LDjvuIpqF",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-8259f-mrfvjbv89eyq9f@resize_w900_nl.webp"
  },
  {
    "id": "22293891288",
    "nome": "Arbatel: A Magia dos Antigos",
    "categoria": "Livros",
    "descricao": "Livro acompanhado de sete sigilos, conforme o anúncio.",
    "afiliado": "https://s.shopee.com.br/60TQjH3nGF",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-m80ul2jmj65t91@resize_w900_nl.webp"
  },
  {
    "id": "58203485830",
    "nome": "Grimório Sagrado e Secreto de São Bento",
    "categoria": "Livros",
    "descricao": "Edição física do Grimório Sagrado e Secreto de São Bento.",
    "afiliado": "https://s.shopee.com.br/7pv4ukFycB",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81ztc-mjkinab07uv738"
  },
  {
    "id": "42328926334",
    "nome": "Entendendo a Batalha Espiritual e a Ação dos Demônios",
    "categoria": "Livros",
    "descricao": "Livro sobre batalha espiritual.",
    "afiliado": "https://s.shopee.com.br/W8UBftnK6",
    "imagem": null
  },
  {
    "id": "41033566426",
    "nome": "Conheça-o Pelo Nome",
    "categoria": "Livros",
    "descricao": "Livro de Rabbi Kirt A. Schneider.",
    "afiliado": "https://s.shopee.com.br/5AuJkL9cQz",
    "imagem": null
  },
  {
    "id": "54256505529",
    "nome": "Como Interpretar Sonhos e Visões",
    "categoria": "Livros",
    "descricao": "Livro sobre sonhos e visões sob uma perspectiva bíblica.",
    "afiliado": "https://s.shopee.com.br/30ppARbqXh",
    "imagem": null
  },
  {
    "id": "18999311808",
    "nome": "Oráculo Estelar — Alê Luz",
    "categoria": "Oráculos",
    "descricao": "Livro de bolso com 29 cartas coloridas, da Editora Madras.",
    "afiliado": "https://s.shopee.com.br/5LDjwrCbLa",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lys1pxwhq0t159@resize_w900_nl.webp"
  },
  {
    "id": "18398956532",
    "nome": "Doutrina e Teologia de Umbanda Sagrada",
    "categoria": "Livros",
    "descricao": "Livro de Rubens Saraceni sobre a Umbanda Sagrada.",
    "afiliado": "https://s.shopee.com.br/1BOAzGhxxC",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lnrhx17zpkuk36@resize_w900_nl.webp"
  },
  {
    "id": "58260930161",
    "nome": "Kit Guardiões",
    "categoria": "Livros",
    "descricao": "Kit com O Guardião da Meia-Noite e O Guardião da Sétima Passagem.",
    "afiliado": "https://s.shopee.com.br/9072JidKbE",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-822xf-moese9xfzo5rd0@resize_w900_nl.webp"
  },
  {
    "id": "23692376165",
    "nome": "Dogma e Ritual de Alta Magia",
    "categoria": "Livros",
    "descricao": "Livro de Eliphas Lévi, edição em português da Madras.",
    "afiliado": "https://s.shopee.com.br/114kn4oz6m",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-7rbku-llm8eagu9iiia2@resize_w900_nl.webp"
  },
  {
    "id": "58260925641",
    "nome": "Kit Aprendiz Maçom",
    "categoria": "Livros",
    "descricao": "Kit com Grau 1 Aprendiz Maçom e Instruções Maçônicas para o Aprendiz.",
    "afiliado": "https://s.shopee.com.br/9AQSW7jPqP",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-822ye-moesegsdaf4c21@resize_w900_nl.webp"
  },
  {
    "id": "21197811943",
    "nome": "Dourada — Elizabeth Peters",
    "categoria": "Livros",
    "descricao": "Livro em português, edição de capa mole da Madras.",
    "afiliado": "https://s.shopee.com.br/8VAliyan61",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-mds0g9xcxdxtf5@resize_w900_nl.webp"
  },
  {
    "id": "22297503562",
    "nome": "Os Deuses Eram Astronautas",
    "categoria": "Livros",
    "descricao": "Livro que explora hipóteses sobre antigos deuses e astronautas.",
    "afiliado": "https://s.shopee.com.br/2VtYa0NEOm",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-luxhj4nzfucg19@resize_w900_nl.webp"
  },
  {
    "id": "18997729174",
    "nome": "A Biblioteca de Nag Hammadi — Volume 1",
    "categoria": "Livros",
    "descricao": "Escrituras gnósticas em edição organizada por James M. Robinson.",
    "afiliado": "https://s.shopee.com.br/3LSfZb9EOV",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lx2ml05pno3jc5@resize_w900_nl.webp"
  },
  {
    "id": "23498044335",
    "nome": "A Radiestesia e Seu Uso Terapêutico",
    "categoria": "Livros",
    "descricao": "Livro de Manoela Costa Lima Valente, edição Madras.",
    "afiliado": "https://s.shopee.com.br/9fMj7KnZtE",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-mbqxj300fkbr9b@resize_w900_nl.webp"
  },
  {
    "id": "19799030179",
    "nome": "Magia Divina das Velas",
    "categoria": "Livros",
    "descricao": "O Livro das Sete Chamas Sagradas, de Rubens Saraceni.",
    "afiliado": "https://s.shopee.com.br/9072KAfDfF",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lnriea1r7f47f4@resize_w900_nl.webp"
  },
  {
    "id": "18397476822",
    "nome": "Necronomicon: As Peregrinações de Alhazred",
    "categoria": "Livros",
    "descricao": "Livro de Donald Tyson. Consulte a disponibilidade no anúncio.",
    "afiliado": "https://s.shopee.com.br/3qOwAjK5Wb",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-7r98o-ln7gtuyblcub54@resize_w900_nl.webp"
  },
  {
    "id": "19599030534",
    "nome": "Os Exilados da Capela",
    "categoria": "Livros",
    "descricao": "Livro de Edgard Armond.",
    "afiliado": "https://s.shopee.com.br/gRuOxuuwe",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-mcmet431b7cxd7@resize_w900_nl.webp"
  },
  {
    "id": "19697458038",
    "nome": "Introdução ao Estudo das Trevas",
    "categoria": "Livros",
    "descricao": "Livro de José Usher, edição Madras.",
    "afiliado": "https://s.shopee.com.br/30ppBJbxk8",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-7r98o-ln7gvu4pfm83a3@resize_w900_nl.webp"
  },
  {
    "id": "20499542085",
    "nome": "O Mago: Um Sistema Completo de Filosofia Oculta",
    "categoria": "Livros",
    "descricao": "Livro de Francis Barret, edição Madras em português.",
    "afiliado": "https://s.shopee.com.br/AKcPutBg4H",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-mbnxkmrvuox366@resize_w900_nl.webp"
  },
  {
    "id": "23397609501",
    "nome": "Registros Akáshicos e Como Acessá-los",
    "categoria": "Livros",
    "descricao": "Livro de Sergio Lopes, edição Madras em português.",
    "afiliado": "https://s.shopee.com.br/6fj7YEbEE2",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lx2ml05pp2nzd7@resize_w900_nl.webp"
  },
  {
    "id": "23992842479",
    "nome": "Rito Escocês Antigo e Aceito",
    "categoria": "Livros",
    "descricao": "Livro sobre os graus 1º ao 33º, edição Madras em português.",
    "afiliado": "https://s.shopee.com.br/1BOB0Byx2a",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-mbhibro6ka8yc0@resize_w900_nl.webp"
  },
  {
    "id": "21598089106",
    "nome": "Vivenciando o Tantra",
    "categoria": "Livros",
    "descricao": "Livro de Jan Day sobre tantra e relacionamentos.",
    "afiliado": "https://s.shopee.com.br/1qdrnZ5uKD",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-m7579xncg293d6@resize_w900_nl.webp"
  },
  {
    "id": "19397690621",
    "nome": "Os Livros Sagrados de Thelema",
    "categoria": "Livros",
    "descricao": "Obra de Aleister Crowley, edição Madras em português.",
    "afiliado": "https://s.shopee.com.br/1BOB0OKZOb",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lvkj7b1cvgsp28@resize_w900_nl.webp"
  },
  {
    "id": "22993861697",
    "nome": "Collectanea Chemica",
    "categoria": "Livros",
    "descricao": "Livro de Edward Waite sobre alquimia e filosofia hermética.",
    "afiliado": "https://s.shopee.com.br/6q2XlL3CHu",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-m80ul2jlva4x83@resize_w900_nl.webp"
  },
  {
    "id": "22593114883",
    "nome": "Corpus Hermeticum Græcum",
    "categoria": "Livros",
    "descricao": "Edição da Cultrix de Corpus Hermeticum Græcum.",
    "afiliado": "https://s.shopee.com.br/8KrLYHwyFE",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-7rd5n-lwywtf9ubiau13@resize_w900_nl.webp"
  },
  {
    "id": "20424168948",
    "nome": "O Caibalion",
    "categoria": "Livros",
    "descricao": "Livro atribuído aos Três Iniciados.",
    "afiliado": "https://s.shopee.com.br/8pnc9IahYC",
    "imagem": "https://down-br.img.susercontent.com/file/b6d696c81b426af7b7e51bc1f61aae09"
  },
  {
    "id": "22093686655",
    "nome": "Sepher Yetzirah",
    "categoria": "Livros",
    "descricao": "Livro de cabala hebraica.",
    "afiliado": "https://s.shopee.com.br/1W11Q8mDl6",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-7r98o-m5x7k4jjeyq815@resize_w900_nl.webp"
  },
  {
    "id": "22098183245",
    "nome": "A Cabala Mística",
    "categoria": "Livros",
    "descricao": "Livro sobre cabala e misticismo.",
    "afiliado": "https://s.shopee.com.br/5VXABZqpo5",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-7r98o-m5x7jxzf0hold1@resize_w900_nl.webp"
  },
  {
    "id": "19999680616",
    "nome": "Testamento de Salomão",
    "categoria": "Livros",
    "descricao": "Livro sobre a tradição mágica salomônica.",
    "afiliado": "https://s.shopee.com.br/BVdpre3P3",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-m8gl7r2tv08h19@resize_w900_nl.webp"
  },
  {
    "id": "23197568957",
    "nome": "O Livro Completo de Bruxaria",
    "categoria": "Livros",
    "descricao": "Livro de Raymond Buckland.",
    "afiliado": "https://s.shopee.com.br/BVeihdLPi",
    "imagem": "https://down-br.img.susercontent.com/file/sg-11134201-7rd6s-lvz1qm568ni9ba@resize_w900_nl.webp"
  },
  {
    "id": "22393113548",
    "nome": "O Grimório Moderno das Bruxas",
    "categoria": "Livros",
    "descricao": "Livro sobre bruxaria moderna.",
    "afiliado": "https://s.shopee.com.br/4fy45BY4zj",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-7r98o-lylbopay55zpec@resize_w900_nl.webp"
  },
  {
    "id": "53168390456",
    "nome": "Kit de pedras dos 7 chakras",
    "categoria": "Cristais",
    "descricao": "Kit com pedras naturais brutas, com opções no anúncio.",
    "afiliado": "https://s.shopee.com.br/6q2Yfs48hJ",
    "imagem": null
  },
  {
    "id": "56918023741",
    "nome": "Bornita bruta — pedra pavão",
    "categoria": "Cristais",
    "descricao": "Pedra bruta anunciada como bornita natural.",
    "afiliado": "https://s.shopee.com.br/AAJ0e6JgfA",
    "imagem": null
  },
  {
    "id": "58260665218",
    "nome": "Kit Prosperidade de cristais",
    "categoria": "Cristais",
    "descricao": "Kit de cristais anunciado como pedras naturais.",
    "afiliado": "https://s.shopee.com.br/6VPiHQisus",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820me-mo8dnsjvgn4426@resize_w900_nl.webp"
  },
  {
    "id": "23498863121",
    "nome": "Quartzo rosa rolado — 250 g",
    "categoria": "Cristais",
    "descricao": "Quartzo rosa rolado em embalagem de 250 g.",
    "afiliado": "https://s.shopee.com.br/5AuKh1R5s3",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134201-820lw-mts67i8aroqq49@resize_w900_nl.webp"
  },
  {
    "id": "22899187606",
    "nome": "Placa de selenita",
    "categoria": "Cristais",
    "descricao": "Placa de selenita de aproximadamente 10,5 × 6 cm, de 130 a 180 g.",
    "afiliado": "https://s.shopee.com.br/8pnd3mlaPg",
    "imagem": null
  },
  {
    "id": "46712697284",
    "nome": "Silício arco-íris bruto",
    "categoria": "Cristais",
    "descricao": "Pedra bruta anunciada como sílex arco-íris.",
    "afiliado": "https://s.shopee.com.br/8pnd3oC3sO",
    "imagem": null
  },
  {
    "id": "21799886700",
    "nome": "Howlita rolada",
    "categoria": "Cristais",
    "descricao": "Pedra rolada de howlita, com tamanho anunciado de 1,5 a 4 cm.",
    "afiliado": "https://s.shopee.com.br/8fUCrbwBf6",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81z1k-mejzqjohwoar60@resize_w900_nl.webp"
  },
  {
    "id": "19799870248",
    "nome": "Jadeíta rolada — 250 g",
    "categoria": "Cristais",
    "descricao": "Jadeíta rolada em embalagem de 250 g.",
    "afiliado": "https://s.shopee.com.br/3B9GJX3bFM",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81z1k-me7dfthsckqp5c@resize_w900_nl.webp"
  },
  {
    "id": "23398924942",
    "nome": "Calcita laranja rolada",
    "categoria": "Cristais",
    "descricao": "Pedra de calcita laranja rolada.",
    "afiliado": "https://s.shopee.com.br/gRvKychvp",
    "imagem": null
  },
  {
    "id": "22698997588",
    "nome": "Tigela de selenita",
    "categoria": "Cristais",
    "descricao": "Tigela de selenita de 7 cm e aproximadamente 100 g.",
    "afiliado": "https://s.shopee.com.br/70LyseMS2M",
    "imagem": null
  },
  {
    "id": "58210623037",
    "nome": "Kit de olho de tigre — 100 g",
    "categoria": "Cristais",
    "descricao": "Kit de pedras olho de tigre roladas, com 100 g.",
    "afiliado": "https://s.shopee.com.br/2BGj7oHISn",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-820lt-mo70lrwf1lvmc4@resize_w900_nl.webp"
  },
  {
    "id": "22698874007",
    "nome": "Ametista chevron rolada — 250 g",
    "categoria": "Cristais",
    "descricao": "Ametista chevron rolada em embalagem de 250 g.",
    "afiliado": "https://s.shopee.com.br/20xIvWe0Uj",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81z1k-me7b0rdzffnmd5@resize_w900_nl.webp"
  },
  {
    "id": "22294445567",
    "nome": "Pulseira de obsidiana negra",
    "categoria": "Acessórios",
    "descricao": "Pulseira de obsidiana negra com contas de 6 mm.",
    "afiliado": "https://s.shopee.com.br/AUvr3DN9MQ",
    "imagem": null
  },
  {
    "id": "58207610638",
    "nome": "Pulseira de palo santo",
    "categoria": "Acessórios",
    "descricao": "Pulseira unissex de palo santo com contas de 8 mm.",
    "afiliado": "https://s.shopee.com.br/5fqbIMELNs",
    "imagem": null
  },
  {
    "id": "23494736645",
    "nome": "Pulseira olho de tigre",
    "categoria": "Acessórios",
    "descricao": "Pulseira unissex com contas de 8 mm.",
    "afiliado": "https://s.shopee.com.br/9V3JrQywYN",
    "imagem": "https://down-br.img.susercontent.com/file/br-11134207-81ztc-miq6gh4rk8ozca@resize_w900_nl.webp"
  },
  {
    "id": "21899851279",
    "nome": "Mini drusa de ametista",
    "categoria": "Cristais",
    "descricao": "Drusa de ametista bruta em tamanho mini.",
    "afiliado": "https://s.shopee.com.br/70LytFyIlD",
    "imagem": null
  },
  {
    "id": "22894380326",
    "nome": "Pirita bruta tamanho M",
    "categoria": "Cristais",
    "descricao": "Pedra de pirita bruta, tamanho M.",
    "afiliado": "https://s.shopee.com.br/W8V9N3ttO",
    "imagem": null
  },
  {
    "id": "51611735341",
    "nome": "Purpurita bruta tamanho P",
    "categoria": "Cristais",
    "descricao": "Pedra de purpurita bruta, tamanho P.",
    "afiliado": "https://s.shopee.com.br/3qOx7Vzbh2",
    "imagem": null
  }
];
