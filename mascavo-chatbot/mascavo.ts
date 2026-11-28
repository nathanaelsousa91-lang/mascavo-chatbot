export const EVENT_PRICES = { age11Plus: 79, age6To10: 56, age0To5: 0, minimum: 948 };
export const SAVORY_FLAVORS = ["Alho", "Calabresa", "Calabresa com cebola", "Napolitana", "Muçarela", "Marguerita", "Milho", "Portuguesa", "Mista", "Bauru", "Americana", "Peito de peru com catupiry", "Caprese", "Alho poró", "Rúcula com tomate seco", "Baiana", "Frango com catupiry", "Caipira", "Palmito", "Palmito catupiry", "Vegetariana", "Abobrinha", "Atum", "Bacon", "Lombo catupiry", "Três queijos"];
export function calculateEvent(age11Plus: number, age6To10: number, age0To5: number) {
  const subtotal = age11Plus * EVENT_PRICES.age11Plus + age6To10 * EVENT_PRICES.age6To10 + age0To5 * EVENT_PRICES.age0To5;
  const total = Math.max(EVENT_PRICES.minimum, subtotal);
  return { subtotal, total, minimumApplied: subtotal < EVENT_PRICES.minimum, deposit: total / 2, balance: total / 2 };
}
export const DISHWARE_NOTICE = "Pratos, talheres e copos não estão inclusos — esses itens devem ser fornecidos pelo cliente.";
export const EVENT_INFO = `Com carinho e técnica, o Chef Pizzaiolo Jean leva uma experiência completa de pizza artesanal ao conforto da sua casa, respeitando os processos tradicionais da verdadeira pizzaria italiana.\n\n1. Começamos com duas entradinhas, com sabores definidos previamente pelo cliente: Crostini (massa fininha e crocante com finalizações variadas) e Sottiletto (massa artesanal recheada, servida quentinha).\n2. Em seguida, servimos as pizzas com sabores escolhidos previamente pelo cliente e convidados.\n3. Nossa equipe leva todos os utensílios e a estrutura necessários para o preparo e serviço das pizzas.\n\n${DISHWARE_NOTICE}`;
export const KNOWLEDGE = {
  ingredientes: "🍕 Nossa Massa\nProduzida com fermentação natural e maturação de 48 horas: mais saborosa, super leve e de fácil digestão, sem estufamento, azia ou queimação. Sem conservantes, aditivos ou aceleradores. Feita com 100% Farinha Italiana de alta qualidade: trigo selecionado que garante maior elasticidade, leveza, sabor incomparável, melhor digestibilidade e textura delicada e aromática.\n\n🍅 Nosso Molho\nPreparado artesanalmente com tomate pelado italiano da cidade de Sarno, na Itália — fresco, equilibrado e cheio de sabor natural.\n\n🌿 Ingredientes Selecionados\nApenas produtos de alta qualidade, cuidadosamente escolhidos, com equilíbrio e respeito ao ingrediente.",
  funcionamento: EVENT_INFO,
  redes: "Instagram: @mascavopizzas\nhttps://www.instagram.com/mascavopizzas?igsh=cjhwejY5dmU4MWU2\nAcesse os destaques para ver fotos e vídeos reais dos eventos.\n\nNossa participação no programa Pizza na Estrada com o Chef Patrick Catapano:\nhttps://youtu.be/SIc3sUCCJJ4?si=FY9JY0Mr8U5p5_lE",
};
export function answerInformation(question: string): string {
  const normalized = question.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/instagram|youtube|video|rede|estrada|catapano/.test(normalized)) return KNOWLEDGE.redes;
  if (/massa|molho|ingrediente|farinha|ferment|sarno/.test(normalized)) return KNOWLEDGE.ingredientes;
  if (/evento|funciona|empresa|chef|jean|mascavo|crostini|sottiletto|prato|talher|copo/.test(normalized)) return EVENT_INFO;
  return "Será um prazer ajudar! Posso contar sobre nossa massa, molho e ingredientes, explicar como funciona o evento ou mostrar nossas redes sociais. Para seu orçamento, escolha Simular Orçamento. 🍕";
}