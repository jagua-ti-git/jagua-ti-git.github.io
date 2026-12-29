"use strict";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

const solutions = {
  crm: {
    name: "Jagua CRM",
    description: "Uma jornada para organizar atendimento, vendas e cobrança com a equipe e o Jaguar.",
    features: ["Caixa de atendimento, histórico do cliente e encaminhamento humano.",
      "Funil de vendas, aprovações de proposta e acompanhamento de cobrança.",
      "Fluxos configuráveis e indicadores para acompanhar a operação."]
  },
  software: {
    name: "Software sob medida",
    description: "Desenvolvimento de aplicações para processos que pedem uma solução própria.",
    features: ["Portais de clientes, áreas administrativas e painéis internos.",
      "Cadastro, consulta e operação com permissões por equipe.",
      "Definição de requisitos, protótipo e implantação por etapas."]
  },
  cloud: {
    name: "Cloud e infraestrutura",
    description: "Planejamento de ambiente e operação para aplicações que precisam crescer com a empresa.",
    features: ["Arquitetura de hospedagem e implantação de aplicações.",
      "Monitoramento, alertas e rotinas de recuperação conforme o projeto.",
      "Revisão de capacidade e dos custos de infraestrutura."]
  },
  automacao: {
    name: "Automação de processos",
    description: "Fluxos que conectam tarefas, eventos e responsáveis para reduzir trabalho repetitivo.",
    features: ["Triagem, distribuição de tarefas e lembretes.",
      "Regras para encaminhar solicitações e pedir aprovações.",
      "Histórico de execução e tratamento das exceções pela equipe."]
  },
  ia: {
    name: "Inteligência artificial",
    description: "Agentes orientados aos processos e à base de conhecimento de cada empresa.",
    features: ["Respostas a perguntas frequentes e qualificação de solicitações.",
      "Resumos e encaminhamento para atendimento humano.",
      "Acompanhamento de casos que precisam de revisão."]
  },
  integracoes: {
    name: "APIs e integrações",
    description: "Conexão entre os sistemas que sua equipe já usa e as ferramentas novas.",
    features: ["Integração com canais de atendimento, ERP, CRM e pagamentos.",
      "Eventos e webhooks para atualização de dados entre ferramentas.",
      "Validação, rastreabilidade e conciliação dos dados sincronizados."]
  }
};

const details = document.getElementById("solution-details");
const topic = document.getElementById("topic");
const solutionContact = document.getElementById("solution-contact");
let chosen;
for (const trigger of document.querySelectorAll("[data-solution]")) {
  trigger.addEventListener("click", () => {
    chosen = solutions[trigger.dataset.solution];
    if (!chosen) return;
    document.getElementById("dialog-title").textContent = chosen.name;
    document.getElementById("dialog-description").textContent = chosen.description;
    const entries = chosen.features.map(text => {
      const item = document.createElement("li");
      item.textContent = text;
      return item;
    });
    document.getElementById("dialog-features").replaceChildren(...entries);
    details.showModal();
  });
}
solutionContact.addEventListener("click", () => {
  if (chosen) {
    topic.value = chosen.name;
    topic.dispatchEvent(new Event("change"));
  }
  details.close();
});
details.addEventListener("click", event => {
  if (event.target === details) details.close();
});

const calculator = document.getElementById("calculator");
const controls = Object.fromEntries(["volume", "share", "minutes", "hourly"].map(id => [id, document.getElementById(id)]));
const units = { volume: value => number.format(value) + " atendimentos", share: value => number.format(value) + "%",
  minutes: value => number.format(value) + " min", hourly: value => money.format(value) };
function updateEstimate() {
  const { volume, share, minutes, hourly } = Object.fromEntries(
    Object.entries(controls).map(([id, element]) => [id, element.valueAsNumber])
  );
  const hours = volume * (share / 100) * minutes / 60;
  const month = hours * hourly;
  const display = { volume: number.format(volume), share: units.share(share), minutes: units.minutes(minutes), hourly: units.hourly(hourly) };
  for (const [id, value] of Object.entries(display)) {
    document.getElementById(id + "-value").textContent = value;
    controls[id].setAttribute("aria-valuetext", units[id](controls[id].valueAsNumber));
  }
  document.getElementById("hours-total").textContent = number.format(hours) + " h";
  document.getElementById("month-total").textContent = money.format(month);
  document.getElementById("year-total").textContent = money.format(month * 12);
}
calculator.addEventListener("input", updateEstimate);
calculator.addEventListener("submit", event => event.preventDefault());
function setScaleScenario() {
  controls.volume.value = "25000";
  updateEstimate();
}
document.getElementById("scale-preset").addEventListener("click", setScaleScenario);
document.getElementById("scale-scenario").addEventListener("click", setScaleScenario);
updateEstimate();

for (const carousel of document.querySelectorAll("[data-carousel]")) {
  const track = carousel.querySelector("[data-track]");
  const back = carousel.querySelector("[data-prev]");
  const next = carousel.querySelector("[data-next]");
  const toggle = carousel.querySelector("[data-autoplay]");
  let stopped = reducedMotion.matches;
  let visible = false;

  function move(direction) {
    const maximum = Math.max(0, track.scrollWidth - track.clientWidth);
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = track.firstElementChild.getBoundingClientRect().width + gap;
    if (maximum < 2) return;
    let to = track.scrollLeft + step * direction;
    if (direction > 0 && track.scrollLeft >= maximum - 2) to = 0;
    if (direction < 0 && track.scrollLeft <= 2) to = maximum;
    track.scrollTo({ left: Math.max(0, Math.min(maximum, to)), behavior: reducedMotion.matches ? "auto" : "smooth" });
  }
  function updateToggle() {
    toggle.textContent = stopped ? "▶" : "Ⅱ";
    toggle.setAttribute("aria-label", stopped ? "Iniciar rotação" : "Pausar rotação");
    toggle.setAttribute("aria-pressed", String(stopped));
  }
  back.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  toggle.addEventListener("click", () => {
    stopped = !stopped;
    updateToggle();
  });
  track.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: .3 }).observe(carousel);
  } else visible = true;
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) stopped = true;
    updateToggle();
  });
  updateToggle();
  window.setInterval(() => {
    if (visible && !document.hidden && !stopped && !carousel.matches(":hover, :focus-within")) move(1);
  }, 5000);
}

const testimonial = document.querySelector("[data-testimonials]");
const quotes = [...testimonial.querySelectorAll("[data-quote]")];
const dots = [...testimonial.querySelectorAll("[data-quote-index]")];
let currentQuote = 0;
function showQuote(index) {
  currentQuote = (index + quotes.length) % quotes.length;
  quotes.forEach((quote, i) => { quote.hidden = i !== currentQuote; });
  dots.forEach((dot, i) => dot.setAttribute("aria-pressed", String(i === currentQuote)));
}
testimonial.querySelector("[data-quote-prev]").addEventListener("click", () => showQuote(currentQuote - 1));
testimonial.querySelector("[data-quote-next]").addEventListener("click", () => showQuote(currentQuote + 1));
dots.forEach((dot, i) => dot.addEventListener("click", () => showQuote(i)));
testimonial.addEventListener("keydown", event => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  showQuote(currentQuote + (event.key === "ArrowLeft" ? -1 : 1));
});

const form = document.getElementById("contact-form");
const draft = document.getElementById("email-draft");
const formStatus = document.getElementById("contact-status");
function clearDraft() {
  draft.hidden = true;
  draft.removeAttribute("href");
  formStatus.textContent = "";
}
form.addEventListener("input", clearDraft);
form.addEventListener("change", clearDraft);
form.addEventListener("submit", event => {
  event.preventDefault();
  const message = document.getElementById("contact-message").value.trim();
  if (!message) {
    formStatus.textContent = "Descreva brevemente o que sua equipe precisa.";
    document.getElementById("contact-message").focus();
    return;
  }
  const subject = "Contato pelo site Jagua-TI – " + topic.value;
  const body = "Olá, equipe Jagua-TI!\n\nTenho interesse em: " + topic.value + "\n\n" + message;
  draft.href = "mailto:comercial@jaguati.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  draft.hidden = false;
  formStatus.textContent = "Rascunho pronto. Abra no seu aplicativo de e-mail para revisar e enviar.";
});

if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("shown");
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  document.documentElement.classList.add("motion");
  for (const block of document.querySelectorAll(".reveal")) reveal.observe(block);
}
