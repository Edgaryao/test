let historiqueBtn = document.querySelector("#btnHistorique");

// --- FONCTION POUR AFFICHER L’HISTORIQUE DES POSITIONS ENREGISTRÉES ---
function afficherHistorique() {
  fetch("http://localhost:5000/historique")
    .then((res) => res.json())
    .then((data) => {
      const container = document.getElementById("historique-body");
      container.innerHTML = ""; // vide le contenu existant

      data.forEach((item) => {
        const ligne = document.createElement("div");
        ligne.textContent = `${item.date} - Lat: ${item.latitude}, Lon: ${item.longitude} - Source: ${item.source}`;
        container.appendChild(ligne);
      });
    })
    .catch((err) => console.log("Erreur récupération historique :", err));
}
historiqueBtn.addEventListener("click", () => {
  afficherHistorique();
});
