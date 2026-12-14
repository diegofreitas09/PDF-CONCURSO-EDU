import { ACERVO_CATALOG, driveSearchUrl } from './acervoCatalog';
const EXISTING_LIBRARY_MATERIALS = [
  { id:"bncc-mec", discipline:"BNCC", title:"BNCC — documento oficial e downloads", type:"Legislação", url:"https://basenacionalcomum.mec.gov.br/a-base" },
  { id:"bncc-res-2017", discipline:"BNCC", title:"Resolução CNE/CP nº 2/2017 — texto integral", type:"PDF", url:"https://basenacionalcomum.mec.gov.br/images/historico/RESOLUCAOCNE_CP222DEDEZEMBRODE2017.pdf" },
  { id:"bncc-atos-cne", discipline:"BNCC", title:"Atos normativos — BNCC e Computação", type:"Legislação", url:"https://acervoportal.mec.gov.br/conselho-nacional-de-educacao/base-nacional-comum-curricular-bncc" },
  { id:"bncc-ldb", discipline:"BNCC", title:"LDB — arts. 26 e 32 e Ensino Médio (texto atualizado)", type:"Legislação", url:"https://www.planalto.gov.br/ccivil_03/leis/l9394.htm" },
  {
    id: "port-gramatica",
    discipline: "Língua Portuguesa",
    title: "Apostila de Gramática",
    type: "PDF",
    url: "https://drive.google.com/file/d/14yRXSu2cFiz5squ5-gV9ptB9l8iMFdSY/view",
  },
  {
    id: "port-fonetica",
    discipline: "Língua Portuguesa",
    title: "Fonética e Fonologia",
    type: "PDF",
    url: "https://drive.google.com/file/d/1CqOSHGD2Wk1OZKAUKIlOkLLegYU0HXhZ/view",
  },
  {
    id: "port-bloco-1",
    discipline: "Língua Portuguesa",
    title: "Bloco de Exercícios 1 — Fonética, Acentuação, Estrutura e Formação de Palavras",
    type: "PDF",
    url: "https://drive.google.com/file/d/1AXsXeclw7CtMOtEg7i-Fpsc6voP19rtU/view",
  },
  {
    id: "port-bloco-1-alt",
    discipline: "Língua Portuguesa",
    title: "Bloco de Exercícios 1 — Versão alternativa",
    type: "PDF",
    url: "https://drive.google.com/file/d/1MYnUa8GLf_Yg7mUAzEfqz7Dpz73TNtmx/view",
  },
  {
    id: "port-bloco-1-gabarito",
    discipline: "Língua Portuguesa",
    title: "Gabarito — Bloco de Exercícios 1",
    type: "Gabarito",
    url: "https://drive.google.com/file/d/1m1zOY3YAbb5JaDFJ59doJeVI4Yo5lQKm/view",
  },
  {
    id: "port-caderno-v2",
    discipline: "Língua Portuguesa",
    title: "Caderno de Questões — Versão 2",
    type: "Questões",
    url: "https://drive.google.com/file/d/1QVJAFHjMbFn7FelZo_NwK5I0wEwXl9NS/view",
  },
];

export const LIBRARY_MATERIALS = [...EXISTING_LIBRARY_MATERIALS, ...ACERVO_CATALOG.map(m=>({...m,url:driveSearchUrl(m.title)}))];
