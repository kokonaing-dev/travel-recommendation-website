const categoryAliases = {
  beach: "beaches",
  beaches: "beaches",
  temple: "temples",
  temples: "temples",
  country: "countries",
  countries: "countries",
};

const countryTimeZones = {
  Australia: "Australia/Sydney",
  Japan: "Asia/Tokyo",
  Brazil: "America/Sao_Paulo",
};

let travelDataPromise;

function normalizeKeyword(keyword) {
  return keyword.trim().toLowerCase();
}

function loadTravelData() {
  if (!travelDataPromise) {
    travelDataPromise = fetch("travel_recommendation_api.json")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Unable to load travel data (${response.status})`);
        }
        return response.json();
      })
      .then((data) => {
        console.log("Travel recommendation data:", data);
        return data;
      })
      .catch((error) => {
        console.error("Travel recommendation fetch failed:", error);
        throw error;
      });
  }

  return travelDataPromise;
}

function createSearchItems(data) {
  const countryItems = data.countries.flatMap((country) =>
    country.cities.map((city) => ({
      ...city,
      category: "Country",
      countryName: country.name,
    })),
  );

  return {
    countries: countryItems,
    temples: data.temples.map((item) => ({ ...item, category: "Temple" })),
    beaches: data.beaches.map((item) => ({ ...item, category: "Beach" })),
  };
}

function findRecommendations(data, keyword) {
  const normalizedKeyword = normalizeKeyword(keyword);
  const searchItems = createSearchItems(data);
  const category = categoryAliases[normalizedKeyword];

  if (category) {
    return searchItems[category];
  }

  const matchedCountries = data.countries.filter((country) =>
    normalizeKeyword(country.name).includes(normalizedKeyword),
  );

  if (matchedCountries.length > 0) {
    return matchedCountries.flatMap((country) =>
      country.cities.map((city) => ({
        ...city,
        category: "Country",
        countryName: country.name,
      })),
    );
  }

  return Object.values(searchItems)
    .flat()
    .filter((item) =>
      normalizeKeyword(item.name).includes(normalizedKeyword),
    );
}

function showStatus(resultsContainer, message) {
  const status = document.createElement("p");
  status.className = "result-status";
  status.textContent = message;
  resultsContainer.replaceChildren(status);
}

function formatCountryTime(countryName) {
  const timeZone = countryTimeZones[countryName];

  if (!timeZone) {
    return "";
  }

  const now = new Date();
  const formattedTime = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).format(now);

  return `Local time in ${countryName}: ${formattedTime}`;
}

function createRecommendationCard(item) {
  const card = document.createElement("article");
  card.className = "recommendation-card";

  const image = document.createElement("img");
  image.src = item.imageUrl;
  image.alt = item.name;
  image.loading = "eager";

  const content = document.createElement("div");
  content.className = "recommendation-card-content";

  const category = document.createElement("p");
  category.className = "recommendation-category";
  category.textContent = item.category;

  const title = document.createElement("h2");
  title.textContent = item.name;

  const description = document.createElement("p");
  description.textContent = item.description;

  content.append(category, title, description);

  const localTime = formatCountryTime(item.countryName);
  if (localTime) {
    const time = document.createElement("time");
    time.className = "recommendation-time";
    time.dateTime = new Date().toISOString();
    time.textContent = localTime;
    content.append(time);
  }

  card.append(image, content);

  return card;
}

function renderRecommendations(resultsContainer, recommendations) {
  if (recommendations.length === 0) {
    showStatus(resultsContainer, "No recommendations found. Try beach, temple, or a country name.");
    return;
  }

  const cards = recommendations.map(createRecommendationCard);
  resultsContainer.replaceChildren(...cards);
}

function clearResults(searchInput, resultsContainer) {
  searchInput.value = "";
  resultsContainer.replaceChildren();
}

function initializeRecommendationSearch() {
  const searchInput = document.querySelector("#searchInput");
  const searchButton = document.querySelector("#searchButton");
  const clearButton = document.querySelector("#clearButton");
  const resultsContainer = document.querySelector("#recommendationResults");

  if (!searchInput || !searchButton || !clearButton || !resultsContainer) {
    return;
  }

  searchButton.addEventListener("click", async () => {
    const keyword = normalizeKeyword(searchInput.value);

    if (!keyword) {
      showStatus(resultsContainer, "Enter a beach, temple, or country keyword.");
      return;
    }

    showStatus(resultsContainer, "Loading recommendations...");

    try {
      const data = await loadTravelData();
      const recommendations = findRecommendations(data, keyword);
      renderRecommendations(resultsContainer, recommendations);
    } catch (error) {
      showStatus(resultsContainer, "Recommendations could not be loaded. Please try again.");
    }
  });

  clearButton.addEventListener("click", () => {
    clearResults(searchInput, resultsContainer);
  });
}

function initializeContactForm() {
  const contactForm = document.querySelector("#contactForm");
  const formStatus = document.querySelector("#formStatus");
  const submitModal = document.querySelector("#submitModal");
  const modalOkButton = document.querySelector("#modalOkButton");

  if (!contactForm || !formStatus || !submitModal || !modalOkButton) {
    return;
  }

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const submission = {
      name: formData.get("name"),
      email: formData.get("email"),
      message: formData.get("message"),
    };

    formStatus.textContent = "Submitting...";

    try {
      const response = await fetch(contactForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submission),
      });

      if (!response.ok) {
        throw new Error(`Submission failed (${response.status})`);
      }

      formStatus.textContent = "";
      contactForm.reset();
      submitModal.showModal();
    } catch (error) {
      console.error("Contact submission failed:", error);
      formStatus.textContent = "Unable to submit your message. Please try again.";
    }
  });

  modalOkButton.addEventListener("click", () => {
    submitModal.close();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initializeRecommendationSearch();
  initializeContactForm();
});
