document.addEventListener("DOMContentLoaded", () => {
  // ============================================================
  // PAGE INDEX.HTML — Zone Météo + Enregistrement
  // ============================================================
  const btnLocalisation = document.querySelector("#btnLocalisation");
  const loader = document.getElementById("loader");
  const resultat = document.getElementById("resultat");
  const conseils = document.getElementById("conseils");

  if (btnLocalisation) {
    // --- Affichage météo automatique au chargement ---
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;

          if (loader) loader.style.display = "block";

          fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,precipitation`,
          )
            .then((res) => res.json())
            .then((data) => {
              const temp = data.current.temperature_2m;
              const vent = data.current.wind_speed_10m;
              const pluie = data.current.precipitation;

              if (loader) loader.style.display = "none";

              let listeConseils = [];
              let score = 0;

              if (temp > 37) {
                score += 2;
                listeConseils.push("Hydratez-vous et évitez le soleil.");
              }
              if (vent > 60) {
                score += 2;
                listeConseils.push(
                  "Restez à l'abri des arbres et structures fragiles.",
                );
              }
              if (pluie > 15) {
                score += 4;
                listeConseils.push("Évitez les zones inondables.");
              }

              if (score === 0)
                listeConseils.push(
                  "🌤 Tout est calme pour l'instant. Profitez de la journée !",
                );

              let niveau = "";
              if (score <= 2) niveau = "✅ Situation normale";
              else if (score <= 5) niveau = "⚠️ Vigilance";
              else if (score <= 7) niveau = "🟠 Danger";
              else niveau = "🔴 Danger critique";

              if (resultat) {
                resultat.innerHTML = `
                  Température : ${temp}°C <br>
                  Vent : ${vent} km/h <br>
                  Pluie : ${pluie} mm <br><br>
                  Niveau : ${niveau}
                `;

                btnLocalisation.style.display = "block";
              }

              if (conseils) conseils.innerHTML = listeConseils.join("<br>");
              if (score >= 8)
                alert("🚨 Alerte critique ! Suivez les consignes !");
            })
            .catch((err) => {
              if (loader) loader.style.display = "none";
              console.error("Erreur API météo :", err);
              alert("Impossible de récupérer la météo.");
            });
        },
        (error) => {
          console.error("Erreur géolocalisation :", error);
          alert(
            "Impossible d'obtenir votre position. Vérifiez que la géolocalisation est activée.",
          );
        },
      );
    }

    // --- Bouton "Enregistrer cette zone" ---
    btnLocalisation.addEventListener("click", () => {
      if (!navigator.geolocation) {
        alert("La géolocalisation n'est pas supportée par votre navigateur.");
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;

          fetch("http://localhost:5000/save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              latitude: lat,
              longitude: lon,
              source: "GPS",
            }),
          })
            .then((res) => {
              if (!res.ok) throw new Error("Réponse serveur : " + res.status);
              return res.text();
            })
            .then(() => {
              alert("✅ Position enregistrée avec succès !");
            })
            .catch((err) => {
              console.error("Erreur enregistrement :", err);
              alert(
                "❌ Impossible d'enregistrer. Vérifiez que le serveur Python est lancé.",
              );
            });
        },
        (err) => {
          console.error("Erreur GPS :", err);
          alert("Impossible d'obtenir la position GPS.");
        },
      );
    });
  }

  // ============================================================
  // PAGE HISTORIQUE.HTML — Affichage du tableau
  // ============================================================
  const historiqueBody = document.getElementById("historique-body");

  if (historiqueBody) {
    historiqueBody.innerHTML = "<tr><td colspan='4'>Chargement...</td></tr>";

    fetch("http://localhost:5000/historique")
      .then((res) => {
        if (!res.ok) throw new Error("Réponse serveur : " + res.status);
        return res.json();
      })
      .then((data) => {
        historiqueBody.innerHTML = "";

        if (data.length === 0) {
          historiqueBody.innerHTML =
            "<tr><td colspan='4'>Aucune donnée enregistrée.</td></tr>";
          return;
        }

        data.forEach((item) => {
          const ligne = document.createElement("tr");
          ligne.innerHTML = `
            <td>${item.latitude}</td>
            <td>${item.longitude}</td>
            <td>${item.date}</td>
            <td>${item.source}</td>
          `;
          historiqueBody.appendChild(ligne);
        });
      })
      .catch((err) => {
        console.error("Erreur récupération historique :", err);
        historiqueBody.innerHTML =
          "<tr><td colspan='4'>❌ Impossible de charger l'historique. Vérifiez que le serveur Python est lancé.</td></tr>";
      });
  }
}); // fin DOMContentLoaded
