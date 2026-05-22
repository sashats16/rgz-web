let currentRate = 0;

// Загрузка курса при загрузке страницы
window.onload = function () {
  loadCurrencyRate();
  loadChartData();
};

// Загрузка текущего курса
function loadCurrencyRate() {
  fetch("https://www.cbr-xml-daily.ru/daily_json.js")
    .then((response) => response.json())
    .then((data) => {
      if (data.Valute.AMD) {
        currentRate = data.Valute.AMD.Value;
        document.getElementById("currentRate").textContent =
          "1 AMD = " + currentRate.toFixed(4) + " RUB (на " + data.Date + ")";
      }
    })
    .catch((error) => {
      console.error("Ошибка загрузки курса:", error);
      document.getElementById("currentRate").textContent =
        "Ошибка загрузки курса";
    });
}

// Конвертация RUB в AMD
function convertRubToAmd() {
  const rubAmount = parseFloat(document.getElementById("rubToAmd").value);
  if (isNaN(rubAmount) || currentRate === 0) {
    document.getElementById("resultRubToAmd").textContent =
      "Введите корректную сумму";
    return;
  }

  const amdAmount = rubAmount / currentRate;
  document.getElementById("resultRubToAmd").textContent =
    rubAmount.toFixed(2) + " RUB = " + amdAmount.toFixed(2) + " AMD";
}

// Конвертация AMD в RUB
function convertAmdToRub() {
  const amdAmount = parseFloat(document.getElementById("amdToRub").value);
  if (isNaN(amdAmount) || currentRate === 0) {
    document.getElementById("resultAmdToRub").textContent =
      "Введите корректную сумму";
    return;
  }

  const rubAmount = amdAmount * currentRate;
  document.getElementById("resultAmdToRub").textContent =
    amdAmount.toFixed(2) + " AMD = " + rubAmount.toFixed(2) + " RUB";
}

// Загрузка данных для графика из ЦБ РФ
function loadChartData() {
  // Формируем диапазон дат (последние 30 дней)
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  const formatDate = (date) => {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const dateReq1 = formatDate(thirtyDaysAgo);
  const dateReq2 = formatDate(today);

  // Код AMD в системе ЦБ
  const amdCode = "R01060";

  // Используем CORS proxy для обхода ограничений
  const cbUrl = `http://www.cbr.ru/scripts/XML_dynamic.asp?date_req1=${dateReq1}&date_req2=${dateReq2}&VAL_NM_RQ=${amdCode}`;
  const corsUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(cbUrl)}`;

  fetch(corsUrl)
    .then((response) => response.json())
    .then((data) => {
      const xmlString = data.contents;
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlString, "text/xml");

      // Извлекаем данные из XML
      const records = xmlDoc.getElementsByTagName("Record");
      const chartData = [];

      for (let i = 0; i < records.length; i++) {
        const date = records[i].getAttribute("Date");
        const valueElement = records[i].getElementsByTagName("Value")[0];
        if (valueElement) {
          const value = parseFloat(valueElement.textContent.replace(",", "."));
          chartData.push({ date, value });
        }
      }

      if (chartData.length > 0) {
        createChart(chartData);
      } else {
        createChartWithTestData();
      }
    })
    .catch((error) => {
      console.error("Ошибка загрузки данных для графика:", error);
    });
}

function createChart(chartData) {
  const chart = document.getElementById("currencyChart");
  const chartInfo = document.getElementById("chartInfo");
  if (!chart) return;

  chart.innerHTML = "";
  chart.classList.add("chart-bars");
  chartInfo.textContent = "Наведите на столбец для просмотра информации";

  const rates = chartData.map((item) => item.value);
  const dates = chartData.map((item) => item.date);
  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates);
  const range = maxRate - minRate || 1;
  const maxHeight = 220;

  rates.forEach((rate, index) => {
    const bar = document.createElement("div");
    bar.className = "chart-bar";
    const height = Math.max(
      20,
      Math.round(((rate - minRate) / range) * maxHeight),
    );
    bar.style.height = `${height}px`;
    bar.dataset.date = dates[index];
    bar.dataset.rate = rate.toFixed(4);

    bar.addEventListener("mouseenter", () => {
      chartInfo.innerHTML =
        "<strong>Дата:</strong> " +
        dates[index] +
        "<br><strong>Курс:</strong> 1 AMD = " +
        rate.toFixed(4) +
        " RUB";
    });

    chart.appendChild(bar);
  });
}