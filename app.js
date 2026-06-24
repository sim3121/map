const startInput = document.getElementById('start');
const endInput = document.getElementById('end');
const startSuggestions = document.getElementById('start-suggestions');
const endSuggestions = document.getElementById('end-suggestions');
const calculateBtn = document.getElementById('calculate-btn');
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');
const distanceEl = document.getElementById('distance');
const mapLink = document.getElementById('map-link');

let activeController = null;
let selectedPlaces = {
  start: null,
  end: null,
};

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? '#dc2626' : '#6b7280';
}

function clearSuggestions(listEl) {
  listEl.innerHTML = '';
  listEl.classList.remove('show');
}

function renderSuggestions(listEl, items, onSelect) {
  if (!items.length) {
    clearSuggestions(listEl);
    return;
  }

  listEl.innerHTML = '';
  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'suggestion-item';
    li.textContent = item.display_name;
    li.addEventListener('click', () => onSelect(item));
    listEl.appendChild(li);
  });
  listEl.classList.add('show');
}

async function searchPlaces(query, listEl, targetKey) {
  if (!query.trim()) {
    clearSuggestions(listEl);
    return;
  }

  if (activeController) {
    activeController.abort();
  }

  activeController = new AbortController();

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}&addressdetails=1`, {
      signal: activeController.signal,
      headers: {
        'Accept-Language': 'ko',
        'User-Agent': 'distance-app/1.0',
      },
    });

    if (!response.ok) {
      throw new Error('검색 실패');
    }

    const data = await response.json();
    renderSuggestions(listEl, data, (place) => {
      selectedPlaces[targetKey] = place;
      const inputEl = targetKey === 'start' ? startInput : endInput;
      inputEl.value = place.display_name;
      clearSuggestions(listEl);
      showStatus(`${place.display_name} 선택됨`);
    });
  } catch (error) {
    if (error.name !== 'AbortError') {
      clearSuggestions(listEl);
      showStatus('검색 결과를 가져오지 못했습니다.', true);
    }
  }
}

async function geocodeText(text) {
  const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(text)}&addressdetails=1`, {
    headers: {
      'Accept-Language': 'ko',
      'User-Agent': 'distance-app/1.0',
    },
  });

  if (!response.ok) {
    throw new Error('지오코딩 실패');
  }

  const data = await response.json();
  return data[0] || null;
}

async function calculateDistance() {
  const startText = startInput.value.trim();
  const endText = endInput.value.trim();

  if (!startText || !endText) {
    showStatus('출발지와 도착지를 모두 입력해 주세요.', true);
    return;
  }

  try {
    if (!selectedPlaces.start) {
      selectedPlaces.start = await geocodeText(startText);
    }

    if (!selectedPlaces.end) {
      selectedPlaces.end = await geocodeText(endText);
    }

    if (!selectedPlaces.start || !selectedPlaces.end) {
      showStatus('입력한 장소를 찾지 못했습니다. 다른 이름으로 다시 검색해 주세요.', true);
      return;
    }

    const start = selectedPlaces.start;
    const end = selectedPlaces.end;

    const routeResponse = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${start.lon},${start.lat};${end.lon},${end.lat}?overview=false`
    );

    if (!routeResponse.ok) {
      throw new Error('경로 조회 실패');
    }

    const routeData = await routeResponse.json();
    const distanceMeters = routeData.routes?.[0]?.distance || 0;
    const distanceKm = (distanceMeters / 1000).toFixed(2);

    distanceEl.textContent = `${distanceKm} km`;
    mapLink.href = `https://www.openstreetmap.org/directions?engine=osrm_car&route=${start.lat}%2C${start.lon}%3B${end.lat}%2C${end.lon}`;
    resultEl.classList.remove('hidden');
    showStatus(`총 ${distanceKm}km 거리로 경로를 계산했습니다.`);
  } catch (error) {
    console.error(error);
    showStatus('거리를 계산하지 못했습니다. 잠시 후 다시 시도해 주세요.', true);
  }
}

startInput.addEventListener('input', (event) => {
  selectedPlaces.start = null;
  searchPlaces(event.target.value, startSuggestions, 'start');
});

endInput.addEventListener('input', (event) => {
  selectedPlaces.end = null;
  searchPlaces(event.target.value, endSuggestions, 'end');
});

calculateBtn.addEventListener('click', calculateDistance);

document.addEventListener('click', (event) => {
  if (!event.target.closest('.input-wrap')) {
    clearSuggestions(startSuggestions);
    clearSuggestions(endSuggestions);
  }
});
