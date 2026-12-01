const searchBar = document.querySelector(".search-bar");
const fields = [...searchBar.querySelectorAll(".search-field")];

const airportIndex = algoliasearch(
   "ZSPO7HB4MN",
   "2a3621a18dca4f1fb757e9ddaea72440",
).initIndex("Airports");

const openField = (field) => {
   fields.forEach((item) => item !== field && closeField(item));
   field.classList.add("is-open");
   field.querySelector("[aria-expanded]").setAttribute("aria-expanded", "true");
};

const closeField = (field) => {
   field.classList.remove("is-open");
   field
      .querySelector("[aria-expanded]")
      .setAttribute("aria-expanded", "false");
};

const clamp = (index, length) => Math.min(Math.max(index, 0), length - 1);

/* City / airport search */
const cityField = searchBar.querySelector(".search-field--city");
const cityInput = cityField.querySelector("#city");
const airportInput = cityField.querySelector("[name='airport']");
const cityHint = cityField.querySelector(".search-dropdown__hint");
const cityResults = cityField.querySelector(".search-dropdown__results");
const hintText = cityHint.textContent;
let activeResult = -1;

const setActiveResult = (index) => {
   activeResult = index;
   [...cityResults.children].forEach((item, i) =>
      item.classList.toggle("is-active", i === index),
   );
   cityResults.children[index]?.scrollIntoView({ block: "nearest" });
};

const airportIcon =
   "https://cdn.prod.website-files.com/6713759f858863c516dbaa19/6739f54808efbe5ead7a23c1_Screenshot_1-removebg-preview.avif";

const chooseAirport = (name) => {
   cityInput.value = name;
   airportInput.value = name;
   [...cityResults.children].forEach((item) =>
      item.classList.toggle("is-selected", item.dataset.name === name),
   );
   closeField(cityField);
};

const renderResults = (names = [], message = hintText) => {
   cityResults.replaceChildren(
      ...names.map((name) => {
         const item = document.createElement("li");
         const icon = document.createElement("img");
         const text = document.createElement("span");
         item.className = "search-result";
         item.classList.toggle("is-selected", name === airportInput.value);
         item.setAttribute("role", "option");
         item.dataset.name = name;
         icon.className = "search-result__icon";
         icon.src = airportIcon;
         icon.alt = "";
         text.className = "search-result__name";
         text.textContent = name;
         item.append(icon, text);
         item.addEventListener("click", () => chooseAirport(name));
         return item;
      }),
   );

   activeResult = -1;
   cityResults.hidden = !names.length;
   cityHint.hidden = names.length > 0;
   cityHint.textContent = message;
};

let searchTimer;
let latestQuery = "";

const searchAirports = () => {
   const query = cityInput.value.trim();
   latestQuery = query;
   clearTimeout(searchTimer);

   if (!query) {
      renderResults();
      return;
   }

   searchTimer = setTimeout(() => {
      airportIndex
         .search(query)
         .then(({ hits }) => {
            if (query !== latestQuery) return;
            const names = hits.map((hit) => hit["All Fields"]).filter(Boolean);
            renderResults(names, "No results found.");
         })
         .catch((error) => {
            console.error("Algolia search error:", error);
            if (query === latestQuery)
               renderResults([], "Error fetching results.");
         });
   }, 300);
};

cityInput.addEventListener("focus", () => openField(cityField));

cityField
   .querySelector(".search-field__control")
   .addEventListener("click", () => {
      cityInput.focus();
      openField(cityField);
   });

cityInput.addEventListener("input", () => {
   airportInput.value = "";
   cityField.classList.remove("has-error");
   openField(cityField);
   searchAirports();
});

cityInput.addEventListener("keydown", (event) => {
   const items = cityResults.children;

   if ((event.key === "ArrowDown" || event.key === "ArrowUp") && items.length) {
      event.preventDefault();
      setActiveResult(
         clamp(
            activeResult + (event.key === "ArrowDown" ? 1 : -1),
            items.length,
         ),
      );
   }

   if (event.key === "Enter" && activeResult > -1) {
      event.preventDefault();
      items[activeResult].click();
   }
});

/* Select dropdowns */
searchBar.querySelectorAll(".search-field--select").forEach((field) => {
   const toggle = field.querySelector(".search-field__control");
   const value = field.querySelector(".search-field__value");
   const input = field.querySelector("input[type='hidden']");
   const options = [...field.querySelectorAll(".search-option")];

   const choose = (option) => {
      options.forEach((item) => {
         item.classList.toggle("is-selected", item === option);
         item.setAttribute("aria-selected", item === option);
      });
      value.textContent = option.textContent;
      input.value = option.dataset.value;
      field.classList.add("has-value");
      closeField(field);
      toggle.focus();
   };

   toggle.addEventListener("click", () => {
      if (field.classList.contains("is-open")) closeField(field);
      else openField(field);
   });

   toggle.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      openField(field);
      (
         options.find((option) => option.classList.contains("is-selected")) ??
         options[0]
      ).focus();
   });

   options.forEach((option, index) => {
      option.addEventListener("click", () => choose(option));
      option.addEventListener("keydown", (event) => {
         if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            options[
               clamp(
                  index + (event.key === "ArrowDown" ? 1 : -1),
                  options.length,
               )
            ].focus();
         }

         if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            choose(option);
         }
      });
   });
});

/* Close on outside click, focus leaving the field, or Escape */
fields.forEach((field) => {
   field
      .querySelector(".search-dropdown")
      .addEventListener("mousedown", (event) => event.preventDefault());
   field.addEventListener("focusout", (event) => {
      if (!field.contains(event.relatedTarget)) closeField(field);
   });
});

document.addEventListener("click", (event) => {
   fields.forEach(
      (field) => !field.contains(event.target) && closeField(field),
   );
});

document.addEventListener("keydown", (event) => {
   const field = fields.find((item) => item.classList.contains("is-open"));
   if (event.key !== "Escape" || !field) return;
   closeField(field);
   field.querySelector("[aria-expanded]").focus();
});

/* Search reserve opportunities */
const apiUrl =
   "https://jettly.com/version-test/api/1.1/wf/search_reserve_opportunities";
const submitButton = searchBar.querySelector(".search-bar__submit");
const flexibilityDays = { "24-hours": 1, "2-3-days": 3, "1-week": 7 };

// MM/DD/YYYY
const formatDate = (date) =>
   [date.getMonth() + 1, date.getDate()]
      .map((part) => String(part).padStart(2, "0"))
      .concat(date.getFullYear())
      .join("/");

const getToDate = (fromDate, flexibility) => {
   const toDate = new Date(fromDate);
   if (flexibility in flexibilityDays)
      toDate.setDate(toDate.getDate() + flexibilityDays[flexibility]);
   else toDate.setFullYear(toDate.getFullYear() + 1);
   return toDate;
};

/* Deal cards */
const results = document.querySelector(".reserve-results");
const resultsGrid = results.querySelector(".reserve-results__grid");
const resultsEmpty = results.querySelector(".reserve-results__empty");
const dealDetailsUrl = "/deal-details?deal_id=";

// Price rule from Trello: > 0 and < 10k = complimentary, >= 10k = paid, no price = request pricing
const complimentaryLimit = 10000;
const dealTypes = {
   member: { badge: "Member Complimentary", button: "View Membership Eligibility" },
   paid: { badge: "Paid Reserve Deal", button: "Book This Deal" },
   request: { badge: "", button: "Request Pricing" },
};

// Static markup only, deal data is filled in with textContent
const dealCardMarkup = `
   <article class="deal-card">
      <a class="deal-card__link" href="#"></a>
      <div class="deal-card__media">
         <div class="deal-card__track"></div>
         <span class="deal-card__badge" data-field="badge"></span>
         <button class="deal-card__arrow deal-card__arrow--prev" type="button" aria-label="Previous image"><span></span></button>
         <button class="deal-card__arrow deal-card__arrow--next" type="button" aria-label="Next image"><span></span></button>
         <span class="deal-card__counter"></span>
      </div>

      <div class="deal-card__body">
         <div class="deal-route">
            <div class="deal-route__end">
               <span class="deal-route__code" data-field="fromCode"></span>
               <span class="deal-route__city" data-field="fromCity"></span>
               <span class="deal-route__region" data-field="fromRegion"></span>
            </div>
            <div class="deal-route__middle">
               <span class="deal-route__duration" data-field="duration"></span>
               <span class="deal-route__path"><img src="assets/airplane.png" alt="" width="22" height="22" /></span>
            </div>
            <div class="deal-route__end deal-route__end--to">
               <span class="deal-route__code" data-field="toCode"></span>
               <span class="deal-route__city" data-field="toCity"></span>
               <span class="deal-route__region" data-field="toRegion"></span>
            </div>
         </div>

         <div class="deal-card__date" data-field="dateRow">
            <img src="assets/calendar.png" alt="" width="20" height="20" />
            <span data-field="date"></span>
            <span class="deal-card__flexible" data-field="dateType"></span>
         </div>

         <p class="deal-card__aircraft" data-field="aircraftRow">
            <img src="assets/plane.svg" alt="" width="18" height="16" />
            <span data-field="aircraft"></span>
         </p>

         <p class="deal-card__specs" data-field="specs"></p>

         <div class="deal-card__note" data-field="note">
            <span class="deal-card__note-icon"><img src="assets/user.png" alt="" width="20" height="20" /></span>
            <p>
               <strong>Flight charge: $0 for eligible members</strong>
               <span>Only on authorized inventory. Fees/taxes may apply</span>
            </p>
         </div>

         <p class="deal-card__price" data-field="priceRow">
            <strong data-field="price"></strong>
            <span>Reserve price (Live)</span>
         </p>

         <span class="deal-card__button" data-field="button"></span>
      </div>
   </article>
`;

const getText = (value) =>
   value === undefined || value === null ? "" : String(value).trim();

const getNumber = (value) => {
   const number = Number(value);
   return value === "" || value === null || Number.isNaN(number) ? null : number;
};

const getDealType = (price) => {
   if (!(price > 0)) return "request";
   return price < complimentaryLimit ? "member" : "paid";
};

// ICAO first, then IATA, then FAA
const getAirportCode = (deal, side) =>
   ["icao", "iata", "faa"]
      .map((type) => getText(deal[`mobile_app_${side}_airport_${type}_code_text`]))
      .find(Boolean) ?? "";

// "US" -> "United States"
const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const getCountryName = (code) => {
   try {
      return countryNames.of(code) ?? code;
   } catch {
      return code;
   }
};

// State first, then country, else blank
const getRegion = (deal, side) => {
   const state = getText(deal[`app_${side}_state_code_text`]);
   if (state) return state;
   const country = getText(deal[`app_${side}_country_code_text`]);
   return country ? getCountryName(country) : "";
};

// "Est. 2 Hours 60 Minutes" -> "3h 0m", "Est. Unavailable" -> ""
const formatDuration = (text) => {
   const value = getText(text);
   const hours = value.match(/(\d+)\s*Hour/i);
   const minutes = value.match(/(\d+)\s*Minute/i);
   if (!hours && !minutes) return "";
   const total = (hours ? +hours[1] * 60 : 0) + (minutes ? +minutes[1] : 0);
   return `${Math.floor(total / 60)}h ${total % 60}m`;
};

// Midnight UTC = FLEXIBLE (date only), otherwise EXACT (date + time in departure timezone)
const isFlexibleDate = (date) =>
   date.getUTCHours() === 0 && date.getUTCMinutes() === 0;

const formatDealDate = (date, flexible, timeZone) => {
   const options = { weekday: "short", day: "numeric", month: "short" };
   if (flexible) options.timeZone = "UTC";
   else Object.assign(options, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

   const format = (zone) =>
      Object.fromEntries(
         new Intl.DateTimeFormat("en-GB", { ...options, ...zone })
            .formatToParts(date)
            .map(({ type, value }) => [type, value]),
      );

   let part;
   try {
      part = format(!flexible && timeZone ? { timeZone } : {});
   } catch {
      part = format({});
   }
   const day = `${part.weekday}, ${part.day} ${part.month}`;
   return flexible ? day : `${day}, ${part.hour}:${part.minute}`;
};

const getDealDate = (deal) => {
   const value = deal.date_date;
   if (value === undefined || value === null || value === "") return null;
   const date = new Date(value);
   return Number.isNaN(date.getTime()) ? null : date;
};

// Currency code first, else the code at the end of the formatted price ("23,700.00 CAD")
const getCurrency = (deal) =>
   getText(deal.app_currency_code_text) ||
   (getText(deal.app_formatted_price_text).match(/\b([A-Z]{3})$/) ?? [])[1] ||
   "";

const formatPrice = (price, currency) => {
   if (!(price > 0)) return "";
   try {
      return new Intl.NumberFormat("en-US", {
         style: currency ? "currency" : "decimal",
         currency: currency || undefined,
         maximumFractionDigits: 0,
      }).format(price);
   } catch {
      return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(price);
   }
};

// "Heavy" + 12 -> "Heavy jet   |   Up to 12 passengers"
const formatSpecs = (deal) => {
   const aircraftClass = getText(deal.app_aircraft_class_name_text);
   const pax = getText(deal.pax1_number);
   return [aircraftClass && `${aircraftClass} jet`, pax && `Up to ${pax} passengers`]
      .filter(Boolean)
      .join("   |   ");
};

// One slide per exterior image, duplicates removed
const getDealImages = (deal) => [
   ...new Set(
      (deal.app_aircraft_exterior_images_list_text ?? []).map(getText).filter(Boolean),
   ),
];

const setupGallery = (card, images) => {
   const track = card.querySelector(".deal-card__track");
   const counter = card.querySelector(".deal-card__counter");
   const arrows = card.querySelectorAll(".deal-card__arrow");
   const slides = images.map(() => {
      const slide = document.createElement("img");
      slide.alt = "";
      slide.decoding = "async";
      return slide;
   });
   let index = 0;

   // Load the current image and its neighbours so the next slide is ready
   const load = (i) => {
      const slide = slides[(i + slides.length) % slides.length];
      if (!slide.src) slide.src = images[slides.indexOf(slide)];
   };

   const show = () => {
      [index, index + 1, index - 1].forEach(load);
      track.style.transform = `translateX(-${index * 100}%)`;
      counter.textContent = `${index + 1}/${images.length}`;
   };

   track.append(...slides);
   counter.hidden = !images.length;
   arrows.forEach((arrow) => (arrow.hidden = images.length < 2));
   if (!images.length) return;

   arrows.forEach((arrow) =>
      arrow.addEventListener("click", () => {
         const step = arrow.classList.contains("deal-card__arrow--next") ? 1 : -1;
         index = (index + step + images.length) % images.length;
         show();
      }),
   );
   show();
};

const createDealCard = (deal) => {
   const wrapper = document.createElement("div");
   wrapper.innerHTML = dealCardMarkup;
   const card = wrapper.firstElementChild;

   const price = getNumber(deal.app_avia_leg_price_number);
   const type = getDealType(price);
   const date = getDealDate(deal);
   const flexible = date ? isFlexibleDate(date) : false;
   const aircraft = getText(deal.app_aircraft_type_text);
   const formattedPrice = type === "paid" ? formatPrice(price, getCurrency(deal)) : "";

   const fields = {
      badge: dealTypes[type].badge,
      fromCode: getAirportCode(deal, "from"),
      toCode: getAirportCode(deal, "to"),
      fromCity: getText(deal.app_from_city_text),
      toCity: getText(deal.app_to_city_text),
      fromRegion: getRegion(deal, "from"),
      toRegion: getRegion(deal, "to"),
      duration: formatDuration(deal.app_flight_duration_text),
      date: date ? formatDealDate(date, flexible, getText(deal.departure_timezone_text)) : "",
      dateType: date ? (flexible ? "Flexible" : "Exact") : "",
      aircraft,
      specs: formatSpecs(deal),
      price: formattedPrice,
      button: dealTypes[type].button,
   };

   // Rows that only show when their content exists
   const rows = {
      dateRow: Boolean(date),
      aircraftRow: Boolean(aircraft),
      note: type === "member",
      priceRow: Boolean(formattedPrice),
   };

   card.querySelectorAll("[data-field]").forEach((element) => {
      const name = element.dataset.field;
      if (name in rows) {
         element.hidden = !rows[name];
         return;
      }
      element.textContent = fields[name];
      element.hidden = !fields[name];
   });

   card.classList.add(`deal-card--${type}`);

   const id = getText(deal._id);
   const link = card.querySelector(".deal-card__link");
   if (id) {
      link.href = `${dealDetailsUrl}${encodeURIComponent(id)}`;
      link.setAttribute(
         "aria-label",
         ["View deal", fields.fromCity, fields.toCity && `to ${fields.toCity}`]
            .filter(Boolean)
            .join(" "),
      );
   } else link.remove();

   setupGallery(card, getDealImages(deal));
   return card;
};

const renderDeals = (deals = []) => {
   resultsGrid.replaceChildren(...deals.map(createDealCard));
   resultsGrid.hidden = !deals.length;
   resultsEmpty.hidden = deals.length > 0;
   results.hidden = false;
};

searchBar.addEventListener("submit", (event) => {
   event.preventDefault();

   const address = cityInput.value.trim();
   if (!address) {
      cityField.classList.add("has-error");
      cityInput.focus();
      return;
   }

   const { distance, flexibility } = Object.fromEntries(
      new FormData(searchBar),
   );
   const fromDate = new Date();
   const params = new URLSearchParams({
      from_date: formatDate(fromDate),
      to_date: formatDate(getToDate(fromDate, flexibility)),
      address,
      items_until: 50,
      items_from: 1,
      radius_miles: distance && distance !== "not-sure" ? distance : 1000,
   });

   submitButton.disabled = true;
   fetch(`${apiUrl}?${params}`)
      .then((response) => {
         if (!response.ok) throw new Error(`HTTP ${response.status}`);
         return response.json();
      })
      .then((data) => {
         console.log("Reserve opportunities:", data);
         renderDeals(data?.response?.deals);
      })
      .catch((error) => {
         console.error("Reserve search error:", error);
         renderDeals();
      })
      .finally(() => (submitButton.disabled = false));
});
