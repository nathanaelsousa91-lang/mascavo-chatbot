import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { calculateEvent, DISHWARE_NOTICE, EVENT_INFO, KNOWLEDGE, SAVORY_FLAVORS, answerInformation } from "@/lib/mascavo";
import logoAsset from "@/assets/mascavo_logo.jpeg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mascavo Pizzas Artesanais — Atendimento Inteligente para Eventos & Fornecimento" },
      { name: "description", content: "Atendimento da Mascavo Pizzas Artesanais com o Chef Pizzaiolo Jean: eventos, sabores e orçamento por faixa etária." },
      { property: "og:title", content: "Mascavo Pizzas Artesanais — Atendimento Inteligente" },
      { property: "og:description", content: "Pizza artesanal no conforto da sua casa. Conheça nossos ingredientes e simule seu orçamento de evento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type Modalidade = "evento" | "fornecedor_massa";
type Diretriz = "standard" | "chef";
type Msg = { from: "bot" | "user"; text: string; time: string };
type Opt = { label: string; value: string };
type Order = { id: string; modalidade: Modalidade; qtd: string; diretriz: Diretriz; total: number };

const PRECOS = {
  evento: { standard: 79 },
  fornecedor_massa: { standard: 55 },
};
const DOCES = ["Maçã verde", "Morango", "Uva verde", "Banana", "Banana nevada"];
const ENTRADAS = ["Crostini alecrim", "Crostini parmesão", "Crostini lemon pepper", "Crostini gergelim com toque de limão", "Sottiletto três queijos", "Sottiletto mortadela", "Sottiletto abobrinha"];
const SABORES = SAVORY_FLAVORS;
const QTDS: Record<Modalidade, { label: string; n: number }[]> = {
  evento: [
    { label: "30 a 50 pessoas", n: 50 },
    { label: "50 a 100 pessoas", n: 100 },
    { label: "Acima de 100 pessoas", n: 150 },
  ],
  fornecedor_massa: [
    { label: "50 unidades", n: 50 },
    { label: "150 unidades", n: 150 },
    { label: "300+ unidades", n: 300 },
  ],
};
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const now = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const TEL = "+55 11 98765-4321";

type Data = { modalidade: Modalidade | null; quantidade: number | null; qtdLabel: string | null; diretriz: Diretriz | null; orcamento: number | null; age11Plus: number | null; age6To10: number | null; age0To5: number | null; criancas: string | null; alergia: string | null; sabores: string[] | null; endereco: string | null; cobertura: boolean | null; pagamento: string | null };
const empty: Data = { modalidade: null, quantidade: null, qtdLabel: null, diretriz: null, orcamento: null, age11Plus: null, age6To10: null, age0To5: null, criancas: null, alergia: null, sabores: null, endereco: null, cobertura: null, pagamento: null };

function Index() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [opts, setOpts] = useState<Opt[]>([]);
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Data>(empty);
  const [webhook, setWebhook] = useState<{ type: string; body: string; ts: string } | null>(null);
  const [rule, setRule] = useState("Aguardando interação do cliente…");
  const [active, setActive] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const history = useRef<{ msgs: Msg[]; opts: Opt[]; step: number; data: Data }[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bot = (text: string, o: Opt[]) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setMsgs((m) => [...m, { from: "bot", text, time: now() }]);
      setOpts(o);
    }, 500);
  };
  const undo = () => {
    const prev = history.current.pop();
    if (!prev) return;
    if (timer.current) clearTimeout(timer.current);
    setMsgs(prev.msgs); setOpts(prev.opts); setStep(prev.step); setData(prev.data);
    setTyped(""); setSel(prev.data.sabores ?? []);
    setRule("Correção: cliente voltou à pergunta anterior → aguardando nova resposta");
  };
  const start = () => {
    history.current = []; setSel([]); setTyped("");
    setMsgs([]); setData(empty); setStep(0); setWebhook(null); setActive(0);
    setRule("Aguardando interação do cliente…");
    bot("Olá! 🍕 Bem-vindo à *Mascavo Pizzas Artesanais*, do Chef Pizzaiolo Jean. É um prazer receber você!\nComo podemos ajudar hoje?", [
      { label: "Simular Orçamento — Evento Completo", value: "evento" },
      { label: "Fornecedor de Massas / Discos (Atacado ou Revenda)", value: "fornecedor_massa" },
    ]);
  };
  useEffect(() => { start(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, opts]);

  const pipeline = (type: string, label: string, ruleText: string, last = false) => {
    setWebhook({ type, body: label, ts: new Date().toISOString() });
    setProcessing(true);
    setActive(1);
    setTimeout(() => setActive(2), 400);
    setTimeout(() => { setActive(3); setRule(ruleText); }, 800);
    setTimeout(() => { if (last) setActive(4); setProcessing(false); }, 1200);
  };

  const choose = (o: Opt) => {
    history.current.push({ msgs, opts, step, data });
    setMsgs((m) => [...m, { from: "user", text: o.label, time: now() }]);
    setOpts([]);
    if (step === 0) {
      const mod = o.value as Modalidade;
      setData({ ...empty, modalidade: mod });
      pipeline("interactive.button_reply", o.label, mod === "evento" ? "Triagem: modalidade = EVENTO → solicitar nº de convidados" : "Triagem: modalidade = FORNECEDOR_MASSA → solicitar volume de unidades");
      bot(mod === "evento" ? `${EVENT_INFO}\n\nVamos preparar seu orçamento! Quantos convidados de 11 anos ou mais estarão presentes? (R$ 79,00 por pessoa)` : "Perfeito! Qual o volume do pedido?", mod === "evento" ? [{ label: "Nenhum convidado de 11+ anos", value: "0" }] : QTDS[mod].map((q) => ({ label: q.label, value: String(q.n) })));
      setStep(1);
    } else if ((step >= 2 && step <= 4) || step === 20 || step === 21 || step === 30 || step === 40) {
      chooseRest(o);
    } else if (step === 1) {
      const n = Number(o.value);
      const mod = data.modalidade;
      if (!mod) return;
      setData((d) => ({ ...d, quantidade: n, qtdLabel: o.label, ...(mod === "evento" ? { age11Plus: n } : {}) }));
      pipeline("interactive.button_reply", o.label, `Qualificação: ${mod === "evento" ? `evento ${n > 50 ? "> 50 pessoas (porte médio/grande)" : "≤ 50 pessoas (porte pequeno)"}` : `fornecimento ${n >= 300 ? "atacado (≥300 un.)" : "revenda"}`} → apresentar diretrizes de cardápio`);
      if (mod === "evento") {
        bot("Quantas crianças de 6 a 10 anos estarão presentes? 🧒\nR$ 56,00 por pessoa. Digite a quantidade no campo abaixo.", [
          { label: "Nenhuma criança de 6 a 10 anos", value: "0" },
        ]);
        setStep(10);
        return;
      }
      bot(`Os discos custam ${brl(PRECOS.fornecedor_massa.standard)} a unidade. Deseja com ou sem cobertura?`, [
        { label: "Com cobertura", value: "com" },
        { label: "Sem cobertura", value: "sem" },
      ]);
      setStep(30);
    } else if (step === 10) {
      const kids = Number(o.value);
      setData((d) => ({ ...d, age6To10: kids }));
      pipeline("text", o.label, `Faixa de 6 a 10 anos: ${kids} × R$ 56,00 → coletar faixa isenta`);
      bot("Quantas crianças de 0 a 5 anos estarão presentes? 👶\nEssa faixa é isenta (R$ 0,00).", [{ label: "Nenhuma criança de 0 a 5 anos", value: "0" }]);
      setStep(12);
    } else if (step === 12) {
      const kids = Number(o.value);
      const olderKids = data.age6To10 ?? 0;
      const totalGuests = (data.age11Plus ?? 0) + olderKids + kids;
      setData((d) => ({ ...d, age0To5: kids, criancas: String(olderKids + kids), quantidade: totalGuests, qtdLabel: `${totalGuests} pessoas` }));
      pipeline("text", o.label, `Faixa de 0 a 5 anos: ${kids} isentos → verificar restrições alimentares`);
      bot("Algum convidado tem alergia ou restrição alimentar? ⚠️\nSe sim, digite qual no campo abaixo.", [{ label: "Ninguém tem alergia", value: "nenhuma" }]);
      setStep(11);
    } else if (step === 11) {
      const al = o.value === "nenhuma" ? "nenhuma" : o.label;
      setData((d) => ({ ...d, alergia: al }));
      pipeline(o.value === "nenhuma" ? "interactive.button_reply" : "text", o.label, al === "nenhuma" ? "Restrições: nenhuma → apresentar diretrizes de cardápio" : `Restrições: ALERGIA "${al}" → sinalizar à cozinha + apresentar cardápio`);
      askMenu("evento");
      setStep(2);
    }
  };
  const askMenu = (mod: Modalidade) => {
    {
      const u = mod === "evento" ? " por pessoa de 11+ anos; 6 a 10 anos: R$ 56,00; 0 a 5 anos: isento. Saída mínima: R$ 948,00" : "/unidade";
      bot(`🍕 *Cardápio Standard* — ${brl(PRECOS[mod].standard)}${u}\nSabores: ${SABORES.join(", ")}.\n🍫 Pizzas doces: ${DOCES.join(", ")}.\n🥖 Entradas (acompanham molho de tomate italiano): ${ENTRADAS.join(", ")}.\n\n👨‍🍳 *Sabores do Chef* — quer algo especial? Fale com o nosso produtor sobre os sabores novos que ele está criando. Valor a combinar.`, [
        { label: "Cardápio Standard", value: "standard" },
        { label: "Solicitar Sabores do Chef", value: "chef" },
      ]);
    }
  };
  const chooseRest = (o: Opt) => {
    if (step === 2) {
      const dir = o.value as Diretriz;
      const mod = data.modalidade;
      if (!mod || data.quantidade === null) return;
      const estimate = mod === "evento" ? calculateEvent(data.age11Plus ?? 0, data.age6To10 ?? 0, data.age0To5 ?? 0).total : PRECOS[mod].standard * data.quantidade;
      const d2: Data = { ...data, diretriz: dir, orcamento: dir === "chef" ? null : estimate };
      setData(d2);
      if (mod === "evento" && dir === "standard") {
        pipeline("interactive.button_reply", o.label, `Regra aplicada: 11+ (${data.age11Plus} × R$ 79,00) + 6–10 (${data.age6To10} × R$ 56,00) + 0–5 (${data.age0To5} isentos); mínimo R$ 948,00 → ${brl(estimate)} → solicitar sabores`);
        setSel([]);
        bot("Ótima escolha! 🍕 Selecione os sabores que deseja no evento (pode marcar vários):", [{ label: "Confirmar sabores", value: "ok" }]);
        setStep(20);
      } else if (mod === "evento") {
        pipeline("interactive.button_reply", o.label, "Regra aplicada: Diretriz SABORES DO CHEF → sem cálculo automático; solicitar endereço");
        bot("📍 Qual o endereço do evento? Digite no campo abaixo.", [{ label: "endereco", value: "endereco" }]);
        setStep(21);
      } else {
        pipeline("interactive.button_reply", o.label, dir === "chef" ? "Regra aplicada: Diretriz SABORES DO CHEF → encaminhar ao produtor" : `Regra aplicada: Fornecimento Standard → ${data.quantidade} × ${brl(PRECOS[mod].standard)} = ${brl((d2.orcamento ?? 0))}`);
        summary(d2);
      }
    } else if (step === 30) {
      const com = o.value === "com";
      const d2: Data = { ...data, cobertura: com, diretriz: "standard", orcamento: PRECOS.fornecedor_massa.standard * (data.quantidade ?? 0) };
      setData(d2);
      pipeline("interactive.button_reply", o.label, `Regra aplicada: Fornecimento ${com ? "COM" : "SEM"} cobertura → ${data.quantidade} × ${brl(PRECOS.fornecedor_massa.standard)} = ${brl((d2.orcamento ?? 0))}${com ? " → solicitar coberturas" : " → solicitar forma de pagamento"}`);
      if (com) {
        setSel([]);
        bot("Selecione as coberturas desejadas (pode marcar várias):", [{ label: "Confirmar sabores", value: "ok" }]);
        setStep(20);
      } else askPay(d2);
    } else if (step === 40) {
      const d2: Data = { ...data, pagamento: o.label };
      setData(d2);
      pipeline("interactive.button_reply", o.label, `Pagamento: ${o.label.toUpperCase()} → gerar resumo para confirmação`);
      summary(d2);
    } else if (step === 20) {
      const sab = o.value.split("|");
      if (data.modalidade === "fornecedor_massa") {
        const d2: Data = { ...data, sabores: sab };
        setData(d2);
        pipeline("interactive.button_reply", o.label, `Coberturas selecionadas: ${sab.length} → solicitar forma de pagamento`);
        askPay(d2);
        return;
      }
      setData((d) => ({ ...d, sabores: sab }));
      pipeline("interactive.button_reply", o.label, `Sabores selecionados: ${sab.length} → solicitar endereço do evento`);
      bot("📍 Qual o endereço do evento? Digite no campo abaixo.", [{ label: "endereco", value: "endereco" }]);
      setStep(21);
    } else if (step === 21) {
      const d2: Data = { ...data, endereco: o.label };
      setData(d2);
      pipeline("text", o.label, "Endereço registrado → solicitar forma de pagamento");
      askPay(d2);
    } else if (step === 3) {
      if (!data.modalidade || !data.qtdLabel || !data.diretriz) return;
      const id = `MSC-${String(1000 + orders.length + 1)}`;
      const order: Order = { id, modalidade: data.modalidade, qtd: data.qtdLabel, diretriz: data.diretriz, total: data.orcamento ?? 0 };
      setOrders((os) => [order, ...os]);
      const chef = data.diretriz === "chef";
      pipeline("interactive.button_reply", o.label, chef ? `Ação: registrar pedido ${id} no CRM + notificar produtor para contato (Sabores do Chef)` : `Ação: registrar pedido ${id} no CRM + enviar orçamento em PDF via WhatsApp`, true);
      bot(chef ? `✅ Solicitação registrada! Pedido *${id}*.\nNosso produtor vai entrar em contato para apresentar os Sabores do Chef. Obrigado! 👨‍🍳` : `✅ Solicitação confirmada! Pedido *${id}*.\nNosso orçamento detalhado foi enviado. Um atendente entrará em contato em breve. Obrigado! 🍕`, []);
      setStep(4);
    }
  };

  const askPay = (_d: Data) => {
    bot("💳 Qual a forma de pagamento?", [
      { label: "Dinheiro", value: "dinheiro" },
      { label: "Pix", value: "pix" },
      { label: "Cartão", value: "cartao" },
    ]);
    setStep(40);
  };
  const summary = (d: Data) => {
    const mod = d.modalidade;
    if (!mod) return;
    const chef = d.diretriz === "chef";
    const ev = mod === "evento"
      ? `\n11 anos ou mais: ${d.age11Plus}\n6 a 10 anos: ${d.age6To10}\n0 a 5 anos: ${d.age0To5} (isentos)\nAlergias: ${d.alergia === "nenhuma" ? "Nenhuma" : d.alergia}${d.sabores ? `\nSabores: ${d.sabores.join(", ")}` : ""}\nEndereço: ${d.endereco}`
      : `\nCobertura: ${d.cobertura ? `Sim — ${(d.sabores ?? []).join(", ")}` : "Sem cobertura"}`;
    const calculation = calculateEvent(d.age11Plus ?? 0, d.age6To10 ?? 0, d.age0To5 ?? 0);
    const eventNotice = mod === "evento" ? `\n\n${DISHWARE_NOTICE}` : "";
    const head = `Modalidade: ${mod === "evento" ? "Evento Completo" : "Fornecimento de Massas"}\nQuantidade: ${d.qtdLabel}${ev}\nPagamento: ${d.pagamento}`;
    if (chef) {
      bot(`📋 *Resumo da solicitação*\n\n${head}\nCardápio: Sabores do Chef 👨‍🍳\n\n💬 O produtor vai conversar com você sobre os sabores especiais e o valor.${mod === "evento" ? "\nReserva: 50% do valor combinado como sinal e 50% no dia do evento." : ""}${eventNotice}`, [{ label: "Solicitar Conversa com o Produtor", value: "confirm" }]);
    } else {
      const unit = PRECOS[mod].standard;
      bot(`📋 *Resumo do orçamento*\n\n${head}\n${mod === "evento" ? "Cardápio: Standard\n" : ""}${mod === "evento" ? `11+ anos: ${d.age11Plus} × R$ 79,00\n6 a 10 anos: ${d.age6To10} × R$ 56,00\n0 a 5 anos: ${d.age0To5} × R$ 0,00\nSubtotal: ${brl(calculation.subtotal)}${calculation.minimumApplied ? "\nSaída mínima aplicada: R$ 948,00 (equivalente a até 12 pessoas)." : ""}` : `Valor: ${brl(unit)} × ${d.quantidade}`}\n\n💰 *Estimativa: ${brl(d.orcamento ?? 0)}*${mod === "evento" ? `\nSinal para confirmação da reserva (50%): ${brl(calculation.deposit)}\nNo dia do evento (50%): ${brl(calculation.balance)}` : ""}${eventNotice}`, [{ label: "Confirmar Solicitação e Gerar Orçamento", value: "confirm" }]);
    }
    setStep(3);
  };

  const payload = {
    cliente_telefone: TEL,
    modalidade: data.modalidade,
    quantidade_pessoas: data.quantidade,
    convidados_11_ou_mais: data.age11Plus,
    convidados_6_a_10: data.age6To10,
    convidados_0_a_5: data.age0To5,
    sinal_reserva: data.modalidade === "evento" && data.orcamento !== null ? data.orcamento / 2 : null,
    saldo_no_evento: data.modalidade === "evento" && data.orcamento !== null ? data.orcamento / 2 : null,
    saida_minima_aplicada: data.modalidade === "evento" && data.orcamento !== null ? String(calculateEvent(data.age11Plus ?? 0, data.age6To10 ?? 0, data.age0To5 ?? 0).minimumApplied) : null,
    quantidade_criancas: data.criancas === null ? null : Number(data.criancas),
    alergias: data.alergia,
    diretriz_cardapio: data.diretriz,
    sabores: data.sabores ? data.sabores.join(", ") : null,
    endereco_evento: data.endereco,
    cobertura: data.cobertura,
    forma_pagamento: data.pagamento,
    orcamento_estimado: data.orcamento,
  };

  return (
    <div className="min-h-screen p-4 lg:p-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-primary lg:text-4xl">Mascavo Pizzas Artesanais</h1>
          <p className="text-sm text-muted-foreground">Atendimento Inteligente para Eventos & Fornecimento</p>
        </div>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">Protótipo acadêmico</span>
      </header>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr]">
        {/* CHAT */}
        <section className="flex min-w-0 h-[78vh] flex-col overflow-hidden rounded-xl border bg-chat-bg shadow-lg">
          <div className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <img src={logoAsset.url} alt="Logo Mascavo" className="size-10 shrink-0 rounded-full bg-card object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">Mascavo Pizzas Artesanais</p>
              <p className="text-xs opacity-80">online</p>
            </div>
            {history.current.length > 0 && step !== 4 && (
              <button onClick={undo} className="rounded-md border border-primary-foreground/30 px-2 py-1 text-xs hover:bg-primary-foreground/10">↩ Corrigir</button>
            )}
            <button onClick={start} className="rounded-md border border-primary-foreground/30 px-2 py-1 text-xs hover:bg-primary-foreground/10">↻ Reiniciar Conversa</button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            {msgs.map((m, i) => (
              <div key={i} className={`flex animate-pop ${m.from === "user" ? "justify-end" : ""}`}>
                <div className={`max-w-[85%] whitespace-pre-line rounded-lg px-3 py-2 text-sm shadow-sm ${m.from === "user" ? "bg-bubble-out" : "bg-bubble-in"}`}>
                  {m.text.split(/(\*[^*]+\*|https:\/\/[^\s]+)/).map((p, j) => p.startsWith("*") ? <b key={j}>{p.slice(1, -1)}</b> : p.startsWith("https://") ? <a key={j} href={p} target="_blank" rel="noopener noreferrer" className="break-all text-primary underline">{p}</a> : p)}
                  <span className="ml-2 float-right mt-1 text-[10px] text-muted-foreground">{m.time}{m.from === "user" && " ✓✓"}</span>
                </div>
              </div>
            ))}
            {step === 20 && opts.length > 0 && (
              <div className="animate-pop space-y-2 pt-1">
                {([["🍕 Salgadas", SABORES], ["🍫 Doces", DOCES], ...(data.modalidade === "evento" ? [["🥖 Entradas (com molho de tomate italiano)", ENTRADAS]] : [])] as [string, string[]][]).map(([title, list]) => (
                <div key={title} className="space-y-1"><p className="text-xs font-semibold text-muted-foreground">{title}</p>
                <div className="flex flex-wrap gap-2">
                  {list.map((f) => {
                    const on = sel.includes(f);
                    return (
                      <button key={f} onClick={() => setSel((x) => (on ? x.filter((y) => y !== f) : [...x, f]))} className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary/20 bg-card text-primary"}`}>
                        {on ? "✓ " : ""}{f}
                      </button>
                    );
                  })}
                </div></div>
                ))}
                <button disabled={sel.length === 0} onClick={() => choose({ label: `Sabores: ${sel.join(", ")}`, value: sel.join("|") })} className="w-full rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
                  Confirmar sabores ({sel.length})
                </button>
              </div>
            )}
            {step !== 20 && step !== 21 && opts.length > 0 && (
              <div className="flex animate-pop flex-col gap-2 pt-1">
                {opts.map((o) => (
                  <button key={o.value} onClick={() => choose(o)} className="rounded-lg border border-primary/20 bg-card px-3 py-2 text-sm font-medium text-primary shadow-sm transition hover:bg-primary hover:text-primary-foreground">
                    {o.label}
                  </button>
                ))}
              </div>
            )}
            {step === 0 && opts.length > 0 ? <div className="flex flex-wrap gap-2 pt-1">
              {([{ label: "Massa, Molho e Ingredientes", value: "ingredientes" }, { label: "Como funciona o evento", value: "funcionamento" }, { label: "Instagram e Pizza na Estrada", value: "redes" }] as const).map((info) => (
                <Button key={info.value} variant="outline" className="h-auto whitespace-normal rounded-lg border-primary/20 bg-card px-3 py-2 text-xs text-primary" onClick={() => {
                  setMsgs((m) => [...m, { from: "user", text: info.label, time: now() }, { from: "bot", text: KNOWLEDGE[info.value], time: now() }]);
                  pipeline("interactive.button_reply", info.label, "Base oficial Mascavo → resposta informativa sem alterar o orçamento");
                }}>{info.label}</Button>
              ))}
            </div> : null}
            <div ref={endRef} />
          </div>
          {((step === 0 || step === 1 || step === 10 || step === 12 || step === 11 || step === 21) && opts.length > 0) || step === 4 ? (
            <form
              className="flex gap-2 border-t bg-muted px-3 py-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (step === 0 || step === 4) {
                  const question = typed.trim();
                  if (!question) return;
                  setTyped("");
                  setMsgs((m) => [...m, { from: "user", text: question, time: now() }, { from: "bot", text: answerInformation(question), time: now() }]);
                  pipeline("text", question, "Consulta à base de conhecimento oficial Mascavo");
                  return;
                }
                if (step === 11 || step === 21) {
                  const t = typed.trim();
                  if (!t) return;
                  setTyped("");
                  choose({ label: t, value: "texto" });
                  return;
                }
                const n = Number(typed);
                const min = data.modalidade === "evento" ? 0 : 1;
                if (!typed.trim() || !Number.isSafeInteger(n) || n < min) return;
                setTyped("");
                if (step === 10 || step === 12) {
                  choose({ label: `${n} crianças de ${step === 10 ? "6 a 10" : "0 a 5"} anos`, value: String(n) });
                  return;
                }
                choose({ label: `${n} ${data.modalidade === "evento" ? "convidados de 11+ anos" : "unidades"}`, value: String(n) });
              }}
            >
              <input
                type={step === 0 || step === 4 || step === 11 || step === 21 ? "text" : "number"}
                min={data.modalidade === "evento" ? 0 : 1}
                step={1}
                aria-label="Mensagem do cliente"
                inputMode={step === 0 || step === 4 || step === 11 || step === 21 ? "text" : "numeric"}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={step === 0 || step === 4 ? "Pergunte sobre a Mascavo…" : step === 12 ? "Quantidade de crianças de 0 a 5 anos…" : step === 21 ? "Rua, número, bairro, cidade…" : step === 10 ? "Quantidade de crianças de 6 a 10 anos…" : step === 11 ? "Digite a alergia (ex.: glúten, lactose)…" : data.modalidade === "evento" ? "Quantidade de convidados de 11+ anos…" : "Ou digite quantas unidades…"}
                className="min-w-0 flex-1 rounded-full border bg-card px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/40"
              />
              <button type="submit" disabled={!typed} className="rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">Enviar</button>
            </form>
          ) : (
            <div className="border-t bg-muted px-4 py-3 text-xs text-muted-foreground">Use os botões acima para responder</div>
          )}
        </section>

        {/* MONITOR */}
        <section className="min-w-0 space-y-3 rounded-xl bg-panel p-4 text-panel-fg shadow-lg">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-sm font-semibold uppercase tracking-wider">Monitor de Arquitetura</h2>
            <span className="flex items-center gap-2 font-mono text-xs text-panel-muted"><span className="size-2 rounded-full bg-ok" /> live</span>
          </div>
          <div className="grid gap-3 xl:grid-cols-2">
            <Stage n={1} title="Webhook WhatsApp (Meta Cloud API)" active={active} processing={processing}>
              {webhook ? (
                <div className="break-words space-y-1 font-mono text-xs">
                  <p><span className="text-ok">POST</span> /webhooks/whatsapp</p>
                  <p className="text-panel-muted">type: <span className="text-code-str">{webhook.type}</span></p>
                  <p className="text-panel-muted">from: <span className="text-code-str">{TEL}</span></p>
                  <p className="text-panel-muted">body: <span className="text-panel-fg">"{webhook.body}"</span></p>
                  <p className="text-panel-muted">ts: <span className="text-code-num">{webhook.ts}</span></p>
                  <p><span className="rounded bg-ok/20 px-1.5 text-ok">HTTP 200 OK</span></p>
                </div>
              ) : <p className="font-mono text-xs text-panel-muted">Aguardando evento…</p>}
            </Stage>
            <Stage n={2} title="Modelagem de Dados (Payload JSON)" active={active} processing={processing}>
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed">
                {"{\n"}
                {Object.entries(payload).map(([k, v], i, a) => (
                  <span key={k}>
                    {"  "}<span className="text-code-key">"{k}"</span>: {v === null ? <span className="text-panel-muted">null</span> : typeof v === "number" ? <span className="text-code-num">{k === "orcamento_estimado" ? v.toFixed(2) : v}</span> : <span className="text-code-str">"{v}"</span>}{i < a.length - 1 ? ",\n" : "\n"}
                  </span>
                ))}
                {"}"}
              </pre>
            </Stage>
          </div>
          <Stage n={3} title="Árvore de Decisão (Regras de Negócio)" active={active} processing={processing}>
            <p key={rule} className="animate-pop break-words font-mono text-xs"><span className="text-warn">▸</span> {rule}</p>
          </Stage>
          <Stage n={4} title="Ação & Registro (Painel de Pedidos)" active={active} processing={processing}>
            {orders.length === 0 ? <p className="font-mono text-xs text-panel-muted">Nenhum pedido registrado ainda.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full font-mono text-xs">
                  <thead className="text-left text-panel-muted"><tr>{["ID", "Modalidade", "Público/Qtd", "Cardápio", "Valor Total", "Status"].map((h) => <th key={h} className="py-1 pr-3 font-normal">{h}</th>)}</tr></thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} className="animate-pop border-t border-panel-border">
                        <td className="py-1.5 pr-3 text-code-key">{o.id}</td>
                        <td className="pr-3">{o.modalidade === "evento" ? "Evento" : "Fornecedor"}</td>
                        <td className="pr-3">{o.qtd}</td>
                        <td className="pr-3">{o.diretriz === "standard" ? "Standard" : "Sabores do Chef"}</td>
                        <td className="pr-3 text-code-num">{o.diretriz === "chef" ? "A combinar" : brl(o.total)}</td>
                        <td><span className="rounded bg-ok/20 px-1.5 text-ok">{o.diretriz === "chef" ? "Aguardando Produtor" : "Orçamento Enviado"}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Stage>
        </section>
      </div>
    </div>
  );
}

function Stage({ n, title, active, processing, children }: { n: number; title: string; active: number; processing: boolean; children: React.ReactNode }) {
  const isActive = active === n && processing;
  const done = active >= n && !isActive;
  return (
    <div className={`min-w-0 rounded-lg border bg-panel-2 p-3 transition ${isActive ? "animate-glow border-warn" : done ? "border-ok/50" : "border-panel-border"}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold"><span className="mr-2 font-mono text-panel-muted">0{n}</span>{title}</h3>
        {isActive ? <span className="rounded-full bg-warn/20 px-2 py-0.5 font-mono text-[10px] text-warn">Processando</span>
          : done ? <span className="rounded-full bg-ok/20 px-2 py-0.5 font-mono text-[10px] text-ok">Concluído</span>
          : <span className="rounded-full bg-panel-border px-2 py-0.5 font-mono text-[10px] text-panel-muted">Aguardando</span>}
      </div>
      {children}
    </div>
  );
}
