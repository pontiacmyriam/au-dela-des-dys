import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";
import prototype from "../public/prototype_vfinal.json";

// Jest's legacy resolver cannot load this subpath's package exports, while
// Vercel's production bundler resolves it correctly. No analytics side effect
// is needed to test the application's UI.
jest.mock("@vercel/speed-insights/react", () => ({ SpeedInsights: () => null }), { virtual: true });
jest.mock("./commercialAnalytics", () => ({ ...jest.requireActual("./commercialAnalytics"), isProductionAnalyticsHost: () => true }));

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: { cancel: jest.fn(), speak: jest.fn(), pause: jest.fn(), resume: jest.fn() },
  });
  global.fetch = jest.fn(() => Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ voyelles: [] }),
  }));
});

afterEach(() => {
  document.getElementById("google-analytics-script")?.remove();
  delete window.__auDelaDesDysGaConfigured;
  delete window.dataLayer;
  jest.restoreAllMocks();
});

test.each([
  ["Tout accepter", "accepted"],
  ["Refuser les non essentiels", "refused"],
])("enregistre le choix de cookies « %s »", async (buttonName, storedValue) => {
  render(<App />);

  expect(await screen.findByRole("heading", { name: "Vos préférences de cookies" })).toBeInTheDocument();
  if (storedValue === "accepted") fireEvent.click(screen.getByRole("checkbox", { name: /Je suis un adulte responsable/ }));
  fireEvent.click(screen.getByRole("button", { name: buttonName }));

  await waitFor(() => {
    expect(localStorage.getItem("cookieConsent")).toBe(storedValue);
    expect(screen.queryByRole("heading", { name: "Vos préférences de cookies" })).not.toBeInTheDocument();
  });

  if (storedValue === "accepted") {
    expect(document.getElementById("google-analytics-script")).toHaveAttribute(
      "src",
      "https://www.googletagmanager.com/gtag/js?id=G-0XBCSQCE21"
    );
  } else {
    expect(document.getElementById("google-analytics-script")).not.toBeInTheDocument();
  }
});

test("personnalise et autorise explicitement Google Analytics", async () => {
  render(<App />);
  await screen.findByRole("heading", { name: "Vos préférences de cookies" });

  fireEvent.click(screen.getByRole("button", { name: "Personnaliser" }));
  expect(document.getElementById("google-analytics-script")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: /Mesure d’audience Google Analytics/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Je suis un adulte responsable/ }));
  fireEvent.click(screen.getByRole("button", { name: "Enregistrer mes choix" }));

  await waitFor(() => {
    expect(localStorage.getItem("cookieConsent")).toBe("analytics-granted");
    expect(document.getElementById("google-analytics-script")).toBeInTheDocument();
  });
});

test("permet de rouvrir les préférences depuis le pied de page", async () => {
  localStorage.setItem("cookieConsent", "refused");
  localStorage.setItem("avatar", "girl");
  render(<App />);

  await waitFor(() => expect(screen.getByRole("button", { name: "Gérer mes cookies" })).toBeInTheDocument());
  fireEvent.click(screen.getByRole("button", { name: "Gérer mes cookies" }));

  expect(screen.getByRole("heading", { name: "Vos préférences de cookies" })).toBeInTheDocument();
});

test("affiche les liens juridiques dès la première visite", async () => {
  render(<App />);
  await screen.findByRole("heading", { name: "Vos préférences de cookies" });

  expect(screen.getByRole("link", { name: "Mentions légales" })).toHaveAttribute("href", "/mentions-legales/");
  expect(screen.getByRole("link", { name: "Politique de confidentialité" })).toHaveAttribute("href", "/politique-confidentialite/");
  expect(screen.getByRole("link", { name: "CGU" })).toHaveAttribute("href", "/cgu/");
  expect(screen.getByRole("link", { name: "CGV" })).toHaveAttribute("href", "/cgv/");
  expect(screen.getByRole("link", { name: "Cookies" })).toHaveAttribute("href", "/politique-cookies/");
});

test("oriente un nouveau profil collège vers les dictées sans changer le nombre gratuit", async () => {
  localStorage.setItem("cookieConsent","refused");
  localStorage.setItem("avatar","girl");
  global.fetch.mockImplementation(() => Promise.resolve({ok:true,json:()=>Promise.resolve(prototype)}));
  render(<App />);
  fireEvent.click(await screen.findByRole("button",{name:/Choisir mon parcours et commencer/}));
  expect(screen.getByRole("heading",{name:"Choisissons ton parcours"})).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Niveau scolaire"),{target:{value:"college"}});
  fireEvent.change(screen.getByLabelText("Ce que tu souhaites travailler"),{target:{value:"spelling"}});
  fireEvent.change(document.getElementById("reading-observation"),{target:{value:"alone"}});
  fireEvent.change(document.getElementById("writing-observation"),{target:{value:"help"}});
  expect(screen.getByRole("status")).toHaveTextContent("Orthographe et dictées");
  fireEvent.click(screen.getByRole("button",{name:"Choisir ce parcours"}));
  expect(localStorage.getItem("freeLearningRoute")).toBe("spelling");
  fireEvent.click(screen.getByRole("button",{name:/🚀 Reprendre mon entraînement/}));
  expect(await screen.findByRole("textbox",{name:"Réponse à l’exercice"})).toBeInTheDocument();
  expect(document.querySelector("audio")).toHaveAttribute("src","/assets/audio/voyelles/voyelles_020.mp3");
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax","22");
  fireEvent.change(screen.getByRole("textbox",{name:"Réponse à l’exercice"}),{target:{value:"ecole"}});
  fireEvent.click(screen.getByRole("button",{name:"✅ Valider"}));
  expect(screen.getByRole("textbox",{name:"Réponse à l’exercice"})).not.toBeDisabled();
  expect(screen.queryByRole("button",{name:"👍 J’ai réussi"})).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("textbox",{name:"Réponse à l’exercice"}),{target:{value:"école"}});
  fireEvent.click(screen.getByRole("button",{name:"✅ Valider"}));
  expect(screen.getByRole("button",{name:"👍 J’ai réussi"})).toBeInTheDocument();
});
test("préserve les anciens parcours et ne remplace pas leurs index", async () => {
  localStorage.setItem("cookieConsent","refused");
  localStorage.setItem("avatar","girl");
  localStorage.setItem("progressByFolder",JSON.stringify({premiers_sons:1}));
  localStorage.setItem("progress",JSON.stringify({folder:"premiers_sons",index:1}));
  global.fetch.mockImplementation(() => Promise.resolve({ok:true,json:()=>Promise.resolve(prototype)}));
  render(<App />);
  fireEvent.click(await screen.findByRole("button",{name:/🚀 Reprendre mon entraînement/}));
  expect(await screen.findByRole("region",{name:"Jeu d'écoute"})).toBeInTheDocument();
  expect(document.querySelector("audio")).toHaveAttribute("src","/assets/audio/quiz/o.mp3");
});

test("garde le scanner gratuit et l'offre uniquement dans l'espace parent", async () => {
  localStorage.setItem("cookieConsent","refused");
  localStorage.setItem("avatar","girl");
  localStorage.setItem("progressByFolder",JSON.stringify({sons_simples:0}));
  localStorage.setItem("progress",JSON.stringify({folder:"sons_simples",index:0}));
  global.fetch.mockImplementation(() => Promise.resolve({ok:true,json:()=>Promise.resolve(prototype)}));
  render(<App />);
  fireEvent.click(await screen.findByRole("button",{name:"👂 Reprendre mon entraînement"}));
  expect(await screen.findByRole("button",{name:"Voir avec un parent"})).toBeInTheDocument();
  expect(screen.queryByRole("button",{name:/S’abonner|7,99 €/})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Voir avec un parent"}));
  expect(screen.getByRole("region",{name:"Abonnement Au-delà des Dys"})).toHaveTextContent("7,99 € par mois");
  fireEvent.click(screen.getByRole("button",{name:"📷 Scanner un exercice"}));
  expect(screen.getByText(/Le scanner est accessible sans abonnement/)).toBeInTheDocument();
  expect(screen.queryByRole("region",{name:"Abonnement Au-delà des Dys"})).not.toBeInTheDocument();
});
test("la lecture à voix haute demande une auto-observation avant de continuer", async () => {
  localStorage.setItem("cookieConsent","refused");
  localStorage.setItem("avatar","girl");
  localStorage.setItem("freeLearningRoute","reading");
  global.fetch.mockImplementation(() => Promise.resolve({ok:true,json:()=>Promise.resolve(prototype)}));
  render(<App />);
  fireEvent.click(await screen.findByRole("button",{name:"👂 Reprendre mon entraînement"}));
  const next = await screen.findByRole("button",{name:"Suivant →"});
  expect(next).toBeDisabled();
  fireEvent.click(screen.getByRole("button",{name:"Je veux relire"}));
  expect(next).toBeDisabled();
  fireEvent.click(screen.getByRole("button",{name:"J’ai lu à voix haute"}));
  expect(next).toBeEnabled();
});

test("le suivi parental distingue une dictée avec correction et ne conserve pas la réponse", async () => {
  localStorage.setItem("cookieConsent","refused");
  localStorage.setItem("avatar","girl");
  localStorage.setItem("freeLearningRoute","spelling");
  global.fetch.mockImplementation(() => Promise.resolve({ok:true,json:()=>Promise.resolve(prototype)}));
  render(<App />);
  fireEvent.click(await screen.findByRole("button",{name:"👂 Reprendre mon entraînement"}));
  fireEvent.change(await screen.findByRole("textbox",{name:"Réponse à l’exercice"}),{target:{value:"ecole"}});
  fireEvent.click(screen.getByRole("button",{name:"✅ Valider"}));
  fireEvent.change(screen.getByRole("textbox",{name:"Réponse à l’exercice"}),{target:{value:"école"}});
  fireEvent.click(screen.getByRole("button",{name:"✅ Valider"}));
  fireEvent.click(screen.getByRole("button",{name:"👍 J’ai réussi"}));
  await waitFor(() => expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","2"));
  fireEvent.click(screen.getByRole("button",{name:"👨‍👩‍👧 Espace Parents"}));
  expect(screen.getByRole("region",{name:"Suivi de l’entraînement"})).toHaveTextContent("Réussites corrigées automatiquement avec indice ou modèle : 1");
  const saved = localStorage.getItem("learningHistoryV1");
  expect(saved).not.toMatch(/ecole|école/);
  expect(JSON.parse(saved)).toHaveLength(1);
});

test("l'audience requiert une confirmation adulte et n'envoie qu'un jalon commercial", async () => {
  localStorage.setItem("cookieConsent","accepted");
  localStorage.setItem("avatar","girl");
  localStorage.setItem("freeLearningRoute","spelling");
  global.fetch.mockImplementation(() => Promise.resolve({ok:true,json:()=>Promise.resolve(prototype)}));
  render(<App />);
  const consent = await screen.findByRole("button",{name:"Tout accepter"});
  expect(consent).toBeDisabled();
  expect(document.getElementById("google-analytics-script")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox",{name:/Je suis un adulte responsable/}));
  fireEvent.click(consent);
  fireEvent.click(await screen.findByRole("button",{name:"👂 Reprendre mon entraînement"}));
  await waitFor(() => {
    const events=window.dataLayer.filter(x=>x[0]==="event").map(x=>x[1]);
    expect(events).toContain("free_trial_started");
    expect(events.filter(name=>name==="free_trial_started")).toHaveLength(1);
  });
  const payload=Array.from(window.dataLayer).filter(x=>x[0]==="event").map(x=>Array.from(x));
  expect(JSON.stringify(payload)).not.toMatch(/spelling|premiers_sons|école|session_id/);
  fireEvent.click(screen.getByRole("button",{name:"Gérer mes cookies"}));
  fireEvent.click(screen.getByRole("button",{name:"Refuser les non essentiels"}));
  expect(localStorage.getItem("commercialTrialMetricsV1")).toBeNull();
});
