// Pingwin Aktualizator 🐧
// Wersja 1.0

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  const selected = document.getElementById(pageId);

  if (selected) {
    selected.classList.remove("hidden");
  }
}

// Ustawienia
const settings = {
  minecraft: "26.3",
  loader: "fabric"
};

// Wyszukiwanie modów w Modrinth
async function searchMods() {
  const searchInput = document.getElementById("search");
  const results = document.getElementById("results");

  const query = searchInput.value.trim();

  if (!query) {
    results.textContent = "Wpisz nazwę moda!";
    return;
  }

  results.textContent = "🐧 Szukam modów...";

  try {
    const url =
      "https://api.modrinth.com/v2/search?query=" +
      encodeURIComponent(query) +
      "&limit=15&facets=" +
      encodeURIComponent(JSON.stringify([
        ["project_type:mod"]
      ]));

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Błąd Modrinth API");
    }

    const data = await response.json();

    results.innerHTML = "";

    if (!data.hits || data.hits.length === 0) {
      results.textContent = "Nie znaleziono modów.";
      return;
    }

    data.hits.forEach(mod => {
      const card = document.createElement("article");
      card.style.cssText = `
        background:#191f38;
        border:1px solid #444d80;
        border-radius:14px;
        padding:16px;
      `;

      const title = document.createElement("h3");
      title.textContent = mod.title;

      const description = document.createElement("p");
      description.textContent = mod.description;

      const button = document.createElement("button");
      button.textContent = "Zobacz wersje";

      button.addEventListener("click", () => {
        showVersions(mod.project_id, card);
      });

      card.append(title, description, button);
      results.appendChild(card);
    });

  } catch (error) {
    results.textContent =
      "Nie udało się połączyć z Modrinth. Spróbuj ponownie.";
    console.error(error);
  }
}

// Pobieranie dostępnych wersji moda
async function showVersions(projectId, container) {
  container.querySelectorAll(".versions").forEach(el => el.remove());

  const info = document.createElement("p");
  info.className = "versions";
  info.textContent = "Sprawdzam dostępne wersje...";
  container.appendChild(info);

  try {
    const url =
      `https://api.modrinth.com/v2/project/${encodeURIComponent(projectId)}/version` +
      `?loaders=${encodeURIComponent(JSON.stringify([settings.loader]))}` +
      `&game_versions=${encodeURIComponent(JSON.stringify([settings.minecraft]))}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Nie udało się pobrać wersji");
    }

    const versions = await response.json();

    info.textContent = "";

    if (versions.length === 0) {
      info.textContent =
        `Brak wersji dla Minecraft ${settings.minecraft} (${settings.loader}).`;
      return;
    }

    versions.forEach(version => {
      const item = document.createElement("div");
      item.style.marginTop = "12px";

      const name = document.createElement("p");
      name.textContent = version.name;

      const download = document.createElement("a");
      download.href = version.files[0].url;
      download.textContent = "Pobierz plik";
      download.target = "_blank";
      download.rel = "noopener noreferrer";
      download.style.color = "#65eaff";

      item.append(name, download);
      info.appendChild(item);
    });

  } catch (error) {
    info.textContent = "Wystąpił błąd podczas sprawdzania wersji.";
    console.error(error);
  }
}

// Wyświetlanie wybranych plików JAR
document.getElementById("modFiles").addEventListener("change", function() {
  const fileList = document.getElementById("fileList");

  fileList.innerHTML = "";

  const files = Array.from(this.files);

  const mods = files.filter(file =>
    file.name.toLowerCase().endsWith(".jar")
  );

  if (mods.length === 0) {
    fileList.textContent = "Nie wybrano plików .jar.";
    return;
  }

  mods.forEach(file => {
    const item = document.createElement("div");
    item.textContent = "🧩 " + file.name;
    fileList.appendChild(item);
  });
});

console.log("🐧 Pingwin Aktualizator uruchomiony!");

// Instalacja najnowszego Pingwin Moda bezpośrednio do folderu mods.
// Działa w przeglądarkach obsługujących File System Access API (np. Chrome).
const installButton = document.getElementById("installPingwinMod");
const installStatus = document.getElementById("installStatus");
const PINGWIN_JAR_URL = "https://raw.githubusercontent.com/pingwinek-432/Pingwin-Aktualizator/main/downloads/pingwin-mod.jar";
const PINGWIN_JAR_NAME = "pingwin-mod.jar";

if (installButton) {
  installButton.addEventListener("click", installLatestPingwinMod);
}

async function installLatestPingwinMod() {
  if (!("showDirectoryPicker" in window)) {
    installStatus.textContent = "Ta przeglądarka nie obsługuje bezpośredniej instalacji. Otwórz stronę w Google Chrome.";
    return;
  }

  let modsDirectory;
  try {
    // Picker musi zostać wywołany bezpośrednio po kliknięciu użytkownika.
    modsDirectory = await window.showDirectoryPicker({ mode: "readwrite" });
  } catch (error) {
    if (error.name === "AbortError") {
      installStatus.textContent = "Anulowano wybór folderu.";
      return;
    }
    installStatus.textContent = "Nie udało się uzyskać dostępu do folderu.";
    return;
  }

  installButton.disabled = true;
  installStatus.textContent = "🐧 Pobieram najnowszy plik moda...";

  try {
    const response = await fetch(PINGWIN_JAR_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Nie znaleziono opublikowanego pliku JAR. Uruchom najpierw Build Pingwin Mod.");
    }
    const newJar = await response.blob();

    // Jeśli plik już istnieje, zachowaj jego kopię pod osobną nazwą.
    let backupMessage = "Nie było poprzedniej wersji do skopiowania.";
    try {
      const oldHandle = await modsDirectory.getFileHandle(PINGWIN_JAR_NAME);
      const oldFile = await oldHandle.getFile();
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupName = "pingwin-mod-backup-" + stamp + ".jar";
      const backupHandle = await modsDirectory.getFileHandle(backupName, { create: true });
      const backupWriter = await backupHandle.createWritable();
      await backupWriter.write(oldFile);
      await backupWriter.close();
      backupMessage = "Kopia poprzedniej wersji: " + backupName;
    } catch (error) {
      if (error.name !== "NotFoundError") throw error;
    }

    const jarHandle = await modsDirectory.getFileHandle(PINGWIN_JAR_NAME, { create: true });
    const writer = await jarHandle.createWritable();
    await writer.write(newJar);
    await writer.close();

    installStatus.textContent = "✅ Zainstalowano " + PINGWIN_JAR_NAME + ". " + backupMessage;
  } catch (error) {
    console.error(error);
    installStatus.textContent = "❌ Instalacja nie powiodła się: " + error.message;
  } finally {
    installButton.disabled = false;
  }
}
