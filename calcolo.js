/* Stima Forfettario – il calcolo (FreeShelf, licenza MIT)
   Tutti i valori sono per i redditi dell'anno 2026. Ogni numero ha accanto la sua fonte in FONTI. */

export const ANNO = 2026;

export const PARAMETRI = {
  sogliaRicavi: 85000,          // L. 190/2014, comma 54, lett. a
  sogliaUscitaImmediata: 100000, // L. 190/2014, comma 71
  sogliaDipendente: 35000,      // L. 190/2014, comma 57, lett. d-ter; 35.000 € per il 2026 (L. 199/2025, comma 27)
  impostaNormale: 0.15,         // L. 190/2014, comma 64
  impostaAvvio: 0.05,           // L. 190/2014, comma 65 (primi 5 anni, attività nuova)
  // Gestione separata INPS 2026 (circolare INPS n. 8 del 3 febbraio 2026)
  gsAliquota: 0.2607,           // professionisti senza altra previdenza obbligatoria
  gsAliquotaAltraCopertura: 0.24, // già pensionati o con altra previdenza obbligatoria
  gsMassimale: 122295,
  // Artigiani e commercianti 2026 (circolare INPS n. 14 del 9 febbraio 2026)
  acMinimale: 18808,
  acPrimaFascia: 56224,
  acMassimale: 122295,          // per chi ha iniziato a versare dal 1996; 93.707 € per chi ha contributi precedenti
  acAliquota: { artigiani: 0.24, commercianti: 0.2448 },
  acMaternita: 7.44,            // 0,62 € al mese
  riduzioneForfettari: 0.35,    // L. 190/2014, comma 77
  // acconti dell'imposta sostitutiva (art. 58 DL 124/2019 e regole generali sugli acconti)
  accontoMinimo: 51.65,
  accontoDueRate: 257.52
};

/* gruppi della tabella dei coefficienti (allegato 4 alla L. 190/2014, come modificato dalla L. 145/2018).
   Per il 2026 si usano ancora questi, con i codici ATECO 2007 (D.Lgs. 81/2025, art. 1). */
export const ATTIVITA = [
  { id: "professioni", coeff: 0.78, nome: "Professioni, consulenza, istruzione e sanità",
    esempi: "consulenti, grafici e designer, fotografi, traduttori, insegnanti e formatori, psicologi, fisioterapisti, agenti assicurativi", ateco: "64–66, 69–75, 85, 86–88", contributi: "gs" },
  { id: "altre", coeff: 0.67, nome: "Altre attività e servizi",
    esempi: "informatica e programmazione, video e editoria, parrucchieri ed estetisti, artigiani che producono, trasporti, pulizie, sport e spettacolo, agricoltura", ateco: "tutti gli altri codici (es. 01–03, 13–33, 49–53, 58–63, 77–82, 90–96)", contributi: "gs" },
  { id: "costruzioni", coeff: 0.86, nome: "Costruzioni e immobiliare",
    esempi: "muratori, idraulici, elettricisti, imbianchini, agenti immobiliari", ateco: "41–43, 68", contributi: "artigiani" },
  { id: "intermediari", coeff: 0.62, nome: "Agenti e rappresentanti di commercio",
    esempi: "agenti di commercio, procacciatori d'affari", ateco: "46.1", contributi: "commercianti" },
  { id: "commercio", coeff: 0.40, nome: "Commercio, negozi ed e-commerce",
    esempi: "negozi, vendita online, commercio all'ingrosso", ateco: "45, 46.2–46.9, 47.1–47.7, 47.9", contributi: "commercianti" },
  { id: "ristorazione", coeff: 0.40, nome: "Alloggio e ristorazione",
    esempi: "bar, ristoranti, affittacamere con partita IVA", ateco: "55–56", contributi: "commercianti" },
  { id: "alimentari", coeff: 0.40, nome: "Produzione di alimenti e bevande",
    esempi: "panifici, pasticcerie artigianali, laboratori alimentari", ateco: "10–11", contributi: "artigiani" },
  { id: "ambulanti-alimentari", coeff: 0.40, nome: "Ambulanti di alimentari e bevande", esempi: "banchi del mercato di cibo e bevande", ateco: "47.81", contributi: "commercianti" },
  { id: "ambulanti-altro", coeff: 0.54, nome: "Ambulanti di altri prodotti", esempi: "banchi del mercato di abbigliamento, oggetti, altro", ateco: "47.82, 47.89", contributi: "commercianti" }
];

const arr = n => Math.round(n * 100) / 100;

/* contributi INPS dovuti per l'anno, sul reddito lordo (ricavi × coefficiente) */
export function contributiDovuti(redditoLordo, d) {
  const P = PARAMETRI;
  if (d.contributi === "gs") {
    const aliquota = d.altraCopertura ? P.gsAliquotaAltraCopertura : P.gsAliquota;
    const base = Math.min(Math.max(0, redditoLordo), P.gsMassimale);
    return { totale: arr(base * aliquota), fissi: 0, eccedenza: arr(base * aliquota), aliquota, base };
  }
  if (d.contributi === "artigiani" || d.contributi === "commercianti") {
    const a = P.acAliquota[d.contributi], k = d.riduzione35 ? 1 - P.riduzioneForfettari : 1;
    const fissi = arr(P.acMinimale * a * k + P.acMaternita);
    const r = Math.min(Math.max(0, redditoLordo), P.acMassimale);
    let ecc = 0;
    if (r > P.acMinimale) ecc += (Math.min(r, P.acPrimaFascia) - P.acMinimale) * a;
    if (r > P.acPrimaFascia) ecc += (r - P.acPrimaFascia) * (a + 0.01);
    ecc = arr(ecc * k);
    return { totale: arr(fissi + ecc), fissi, eccedenza: ecc, aliquota: a };
  }
  // cassa professionale o altro: l'importo lo inserisce chi usa il programma
  const c = Math.max(0, +d.contributiCassa || 0);
  return { totale: arr(c), fissi: 0, eccedenza: arr(c), aliquota: null };
}

/* d = { attivita | coefficiente, ricavi, contributi: "gs"|"artigiani"|"commercianti"|"cassa", altraCopertura, riduzione35,
         avvio (true = 5%), primoAnno, contributiCassa, contributiVersatiManuale (facoltativo), redditoDipendente } */
export function calcola(d) {
  const P = PARAMETRI;
  const att = ATTIVITA.find(a => a.id === d.attivita);
  const coeff = d.coefficiente != null ? d.coefficiente : att ? att.coeff : 0.67;
  const ricavi = Math.max(0, +d.ricavi || 0);
  const redditoLordo = arr(ricavi * coeff);
  const contr = contributiDovuti(redditoLordo, d);

  // contributi che si deducono: quelli VERSATI nell'anno (principio di cassa)
  let dedotti, comeDedotti;
  if (d.contributiVersatiManuale != null && d.contributiVersatiManuale !== "") {
    dedotti = Math.max(0, +d.contributiVersatiManuale); comeDedotti = "manuale";
  } else if (d.primoAnno) {
    // il primo anno si versano solo le rate fisse di maggio, agosto e novembre (artigiani e commercianti);
    // per la gestione separata non si versa nulla fino a giugno dell'anno dopo
    dedotti = d.contributi === "artigiani" || d.contributi === "commercianti" ? arr(contr.fissi * 3 / 4) : (d.contributi === "cassa" ? contr.totale : 0);
    comeDedotti = "primo-anno";
  } else { dedotti = contr.totale; comeDedotti = "stabile"; }
  dedotti = Math.min(dedotti, redditoLordo);

  const imponibile = arr(Math.max(0, redditoLordo - dedotti));
  const aliquota = d.avvio ? P.impostaAvvio : P.impostaNormale;
  const imposta = arr(imponibile * aliquota);
  const netto = arr(ricavi - contr.totale - imposta);

  const avvisi = [];
  if (ricavi > P.sogliaUscitaImmediata) avvisi.push({ grave: true, id: "oltre100", testo: `Oltre ${eur(P.sogliaUscitaImmediata)} di incassi si esce dal forfettario subito, già da quest'anno, e dalla fattura che supera la soglia si applica l'IVA. Questa stima non vale più: serve un commercialista.` });
  else if (ricavi > P.sogliaRicavi) avvisi.push({ grave: true, id: "oltre85", testo: `Oltre ${eur(P.sogliaRicavi)} di incassi quest'anno resti forfettario, ma dall'anno prossimo passi al regime ordinario. Parlane presto con un commercialista.` });
  if (d.redditoDipendente && +d.redditoDipendente > P.sogliaDipendente) avvisi.push({ grave: true, id: "dipendente", testo: `Con più di ${eur(P.sogliaDipendente)} di stipendio o pensione nell'anno prima non si può stare nel forfettario (salvo che il lavoro sia finito). Verifica con un CAF o un commercialista.` });
  if (d.contributi === "cassa") avvisi.push({ grave: false, id: "cassa", testo: "Le casse professionali hanno regole loro: qui i contributi li inserisci tu, il programma calcola solo l'imposta." });

  return {
    coeff, ricavi, redditoLordo, contributi: contr, dedotti: arr(dedotti), comeDedotti, imponibile, aliquota, imposta, netto,
    perCento: ricavi ? { tasse: imposta / ricavi * 100, contributi: contr.totale / ricavi * 100, tuoi: Math.max(0, netto) / ricavi * 100 } : { tasse: 0, contributi: 0, tuoi: 0 },
    alMese: arr((contr.totale + imposta) / 12),
    scadenze: scadenze(d, contr, imposta),
    avvisi
  };
}

/* calendario dei pagamenti, metodo storico: l'anno dopo si suppone uguale a questo */
export function scadenze(d, contr, imposta) {
  const P = PARAMETRI, S = ANNO, N = ANNO + 1;
  const righe = [];
  const add = (quando, cosa, importo, nota) => { if (importo > 0.004) righe.push({ quando, cosa, importo: arr(importo), nota }); };
  const ac = d.contributi === "artigiani" || d.contributi === "commercianti";
  const gs = d.contributi === "gs";

  // acconto dell'imposta per l'anno dopo = 100% dell'imposta di quest'anno
  const acc = imposta <= P.accontoMinimo ? 0 : imposta;
  const accGiugno = acc >= P.accontoDueRate ? acc / 2 : 0, accNov = acc - accGiugno;
  // contributi sul reddito (gestione separata ed eccedenza): acconto dell'80%, in due rate del 40%
  const sulReddito = gs ? contr.totale : ac ? contr.eccedenza : 0;

  if (d.primoAnno) {
    if (ac) { add(`maggio ${S}`, "Contributi fissi INPS, 1ª rata", contr.fissi / 4); add(`agosto ${S}`, "Contributi fissi INPS, 2ª rata", contr.fissi / 4); add(`novembre ${S}`, "Contributi fissi INPS, 3ª rata", contr.fissi / 4); add(`febbraio ${N}`, "Contributi fissi INPS, 4ª rata", contr.fissi / 4); }
    add(`giugno ${N}`, `Imposta ${S}: tutto il saldo`, imposta, "il primo anno non si pagano acconti, quindi il saldo è l'intera imposta");
    add(`giugno ${N}`, `Imposta ${N}: primo acconto`, accGiugno);
    add(`giugno ${N}`, gs ? `Contributi ${S}: tutto il saldo` : `Contributi ${S} oltre il minimale: saldo`, sulReddito);
    add(`giugno ${N}`, `Contributi ${N}: primo acconto (40%)`, sulReddito * 0.4);
    add(`novembre ${N}`, `Imposta ${N}: ${accGiugno ? "secondo" : "unico"} acconto`, accNov);
    add(`novembre ${N}`, `Contributi ${N}: secondo acconto (40%)`, sulReddito * 0.4);
  } else {
    if (ac) { add(`maggio, agosto, novembre ${N} e febbraio ${N + 1}`, "Contributi fissi INPS, 4 rate uguali da", contr.fissi / 4); }
    add(`giugno ${N}`, `Imposta ${S}: saldo`, acc ? 0 : imposta, acc ? "" : "imposta piccola: niente acconti, si paga tutta a saldo");
    add(`giugno ${N}`, `Imposta ${N}: primo acconto`, accGiugno);
    add(`giugno ${N}`, `Contributi: saldo ${S} (20%) e primo acconto ${N} (40%)`, sulReddito * 0.6);
    add(`novembre ${N}`, `Imposta ${N}: ${accGiugno ? "secondo" : "unico"} acconto`, accNov);
    add(`novembre ${N}`, `Contributi ${N}: secondo acconto (40%)`, sulReddito * 0.4);
  }
  if (d.contributi === "cassa") righe.push({ quando: "secondo la tua cassa", cosa: "Contributi alla cassa professionale", importo: contr.totale, nota: "date e rate le decide la cassa" });
  return righe;
}

export function eur(n, dec = 0) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n || 0);
}

export const FONTI = [
  { nome: "Legge 190/2014, commi 54–89 (il regime forfettario)", url: "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2014-12-23;190" },
  { nome: "Legge di bilancio 2026 (L. 199/2025, comma 27): soglia di 35.000 € per stipendi e pensioni", url: "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2025-12-30;199" },
  { nome: "D.Lgs. 81/2025, art. 1: per ora restano i coefficienti con i vecchi codici ATECO", url: "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-06-12;81" },
  { nome: "INPS, Gestione separata: aliquote 2026 (circolare n. 8 del 3/2/2026)", url: "https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestione-separata-le-aliquote-contributive-per-il-2026.html" },
  { nome: "INPS, Artigiani e commercianti: contributi 2026 (circolare n. 14 del 9/2/2026)", url: "https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestioni-artigiani-e-commercianti-i-contributi-per-il-2026.html" },
  { nome: "DL 124/2019, art. 58: acconti in due rate del 50%", url: "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2019-10-26;124" }
];
