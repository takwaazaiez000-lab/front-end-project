
const NIVEAUX = {
    facile:    { nom: "Facile",    paires: 6,  colonnes: 4 },
    moyen:     { nom: "Moyen",     paires: 8,  colonnes: 4 },
    difficile: { nom: "Difficile", paires: 12, colonnes: 6 }
};

const THEMES = {
    animaux: ["🐱", "🐶", "🦊", "🐼", "🐸", "🦁", "🐵", "🐰", "🐯", "🐨", "🐙", "🦄"],
    fruits:  ["🍎", "🍌", "🍇", "🍓", "🍍", "🍒", "🥝", "🍉", "🍑", "🍋", "🥥", "🍐"],
    espace:  ["🚀", "🌍", "🌙", "⭐", "🪐", "☄️", "👽", "🛰️", "☀️", "🌌", "🔭", "🛸"]
};

const CLE_SCORES = "memoryScores";   
const DELAI_RETOUR = 800;            

const plateau       = document.getElementById("plateau");
const selectNiveau  = document.getElementById("niveau");
const selectTheme   = document.getElementById("theme");
const btnRejouer    = document.getElementById("btnRejouer");
const btnReset      = document.getElementById("btnReset");
const btnFermer     = document.getElementById("btnFermer");
const spanCoups     = document.getElementById("coups");
const spanTemps     = document.getElementById("temps");
const spanMeilleur  = document.getElementById("meilleur");
const corpsScores   = document.getElementById("corpsScores");
const fenetreVictoire = document.getElementById("victoire");
const texteVictoire = document.getElementById("texteVictoire");

let premiere = null;    
let verrou = false;     
let coups = 0;          
let trouvees = 0;      
let secondes = 0;       
let chrono = null;      

function melanger(tableau) {
    for (let i = tableau.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tableau[i], tableau[j]] = [tableau[j], tableau[i]];
    }
    return tableau;
}
function lireScores() {
    try {
        return JSON.parse(localStorage.getItem(CLE_SCORES)) || {};
    } catch (erreur) {
        return {};
    }
}

function afficherMeilleur() {
    const score = lireScores()[selectNiveau.value];
    spanMeilleur.textContent = score
        ? score.coups + " coups / " + score.temps + " s"
        : "-";
}
function afficherTableauScores() {
    const scores = lireScores();
    corpsScores.innerHTML = "";

    for (const cle in NIVEAUX) {
        const ligne = document.createElement("tr");
        const tdNiveau = document.createElement("td");
        const tdCoups = document.createElement("td");
        const tdTemps = document.createElement("td");

        tdNiveau.textContent = NIVEAUX[cle].nom;
        tdCoups.textContent = scores[cle] ? scores[cle].coups : "-";
        tdTemps.textContent = scores[cle] ? scores[cle].temps + " s" : "-";

        ligne.appendChild(tdNiveau);
        ligne.appendChild(tdCoups);
        ligne.appendChild(tdTemps);
        corpsScores.appendChild(ligne);
    }
}

function enregistrerScore() {
    const scores = lireScores();
    const niveau = selectNiveau.value;
    const ancien = scores[niveau];

    const estRecord = !ancien
        || coups < ancien.coups
        || (coups === ancien.coups && secondes < ancien.temps);

    if (estRecord) {
        scores[niveau] = { coups: coups, temps: secondes };
        localStorage.setItem(CLE_SCORES, JSON.stringify(scores));
    }
    return estRecord;
}
function creerCarte(symbole) {
    const carte = document.createElement("div");
    carte.className = "carte";
    carte.dataset.symbole = symbole;
    carte.tabIndex = 0;                          
    carte.setAttribute("role", "button");
    carte.setAttribute("aria-label", "Carte cachée");

    const interieur = document.createElement("div");
    interieur.className = "interieur";

    const dos = document.createElement("div");
    dos.className = "face dos";
    dos.textContent = "?";

    const avant = document.createElement("div");
    avant.className = "face avant";
    avant.textContent = symbole;

    interieur.appendChild(dos);
    interieur.appendChild(avant);
    carte.appendChild(interieur);

    carte.addEventListener("click", function () {
        cliquerCarte(carte);
    });
    carte.addEventListener("keydown", function (evenement) {
        if (evenement.key === "Enter" || evenement.key === " ") {
            evenement.preventDefault();
            cliquerCarte(carte);
        }
    });

    return carte;
}

function demarrer() {
    clearInterval(chrono);
    chrono = null;
    premiere = null;
    verrou = false;
    coups = 0;
    trouvees = 0;
    secondes = 0;
    spanCoups.textContent = 0;
    spanTemps.textContent = 0;
    fenetreVictoire.classList.add("cache");
    afficherMeilleur();

    
    const niveau = NIVEAUX[selectNiveau.value];
    const symboles = THEMES[selectTheme.value].slice(0, niveau.paires);
    const cartes = melanger(symboles.concat(symboles));   
    plateau.innerHTML = "";
    plateau.style.gridTemplateColumns = "repeat(" + niveau.colonnes + ", 1fr)";
    cartes.forEach(function (symbole) {
        plateau.appendChild(creerCarte(symbole));
    });
}

function lancerChrono() {
    if (chrono !== null) return;
    chrono = setInterval(function () {
        secondes++;
        spanTemps.textContent = secondes;
    }, 1000);
}

function cliquerCarte(carte) {
    if (verrou
        || carte.classList.contains("retournee")
        || carte.classList.contains("trouvee")) {
        return;
    }

    lancerChrono();
    carte.classList.add("retournee");
    carte.setAttribute("aria-label", "Carte " + carte.dataset.symbole);

    if (premiere === null) {
        premiere = carte;
        return;
    }

    coups++;
    spanCoups.textContent = coups;
    verifierPaire(premiere, carte);
    premiere = null;
}

function verifierPaire(a, b) {
    if (a.dataset.symbole === b.dataset.symbole) {
        a.classList.add("trouvee");
        b.classList.add("trouvee");
        trouvees++;

        if (trouvees === NIVEAUX[selectNiveau.value].paires) {
            finDePartie();
        }
    } else {
        verrou = true;
        setTimeout(function () {
            a.classList.remove("retournee");
            b.classList.remove("retournee");
            a.setAttribute("aria-label", "Carte cachée");
            b.setAttribute("aria-label", "Carte cachée");
            verrou = false;
        }, DELAI_RETOUR);
    }
}

function finDePartie() {
    clearInterval(chrono);
    chrono = null;

    const record = enregistrerScore();
    texteVictoire.textContent =
        coups + " coups en " + secondes + " secondes."
        + (record ? " 🏆 Nouveau meilleur score !" : "");

    setTimeout(function () {
        fenetreVictoire.classList.remove("cache");
    }, 600);

    afficherMeilleur();
    afficherTableauScores();
}

btnRejouer.addEventListener("click", demarrer);
btnFermer.addEventListener("click", demarrer);
selectNiveau.addEventListener("change", demarrer);
selectTheme.addEventListener("change", demarrer);

btnReset.addEventListener("click", function () {
    if (confirm("Supprimer tous les meilleurs scores ?")) {
        localStorage.removeItem(CLE_SCORES);
        afficherTableauScores();
        afficherMeilleur();
    }
});

afficherTableauScores();
demarrer();