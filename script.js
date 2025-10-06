document.addEventListener('DOMContentLoaded', function() {

    // --- ELEMEN DOM ---
    const mapContainer = document.getElementById('map');
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const searchInfo = document.getElementById('search-info');
    const findMeBtn = document.getElementById('find-me-btn');

    // --- 1. INISIALISASI PETA ---
    const map = L.map(mapContainer).setView([-6.2088, 106.8456], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Variabel untuk menyimpan marker dan polygon aktif
    let currentMarker = null;
    let currentPolygon = null;

    // --- 2. SISTEM PENCARIAN KUSTOM ---
    searchForm.addEventListener('submit', function(e) {
        e.preventDefault(); // Mencegah reload halaman
        const query = searchInput.value.trim();
        if (!query) return;

        // Tampilkan status loading
        setSearchInfo('Mencari lokasi...', 'loading');
        searchBtn.disabled = true;
        searchBtn.innerHTML = '<span>Mencari...</span>';

        // Panggil API Nominatim
        const apiUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=1`;

        fetch(apiUrl)
            .then(response => response.json())
            .then(data => {
                if (data && data.length > 0) {
                    const result = data[0];
                    displayResult(result);
                    setSearchInfo(`Lokasi "${result.display_name}" ditemukan!`, 'success');
                } else {
                    clearMap();
                    setSearchInfo('Lokasi tidak ditemukan. Coba kata kunci lain.', 'error');
                }
            })
            .catch(err => {
                console.error('Error:', err);
                setSearchInfo('Terjadi kesalahan saat mencari lokasi.', 'error');
            })
            .finally(() => {
                // Kembalikan tombol ke keadaan semula
                searchBtn.disabled = false;
                searchBtn.innerHTML = '<span>Cari</span>';
            });
    });

    function displayResult(result) {
        clearMap(); // Bersihkan peta sebelumnya

        const lat = parseFloat(result.lat);
        const lon = parseFloat(result.lon);
        const bounds = result.boundingbox;

        // Buat polygon untuk area
        const poly = L.polygon([
            [bounds[0], bounds[2]],
            [bounds[1], bounds[2]],
            [bounds[1], bounds[3]],
            [bounds[0], bounds[3]]
        ], { color: '#667eea', weight: 2, fillOpacity: 0.1 }).addTo(map);
        currentPolygon = poly;

        // Buat marker
        const marker = L.marker([lat, lon]).addTo(map);
        currentMarker = marker;

        // Buat konten popup
        let popupContent = `<h3>${result.display_name}</h3>`;
        if (result.address) {
            const address = result.address;
            if (address.road) popupContent += `<p><strong>Jalan:</strong> ${address.road}</p>`;
            if (address.suburb) popupContent += `<p><strong>Kelurahan:</strong> ${address.suburb}</p>`;
            if (address.city_district) popupContent += `<p><strong>Kecamatan:</strong> ${address.city_district}</p>`;
            if (address.city || address.town || address.village) popupContent += `<p><strong>Kota/Kab:</strong> ${address.city || address.town || address.village}</p>`;
            if (address.state) popupContent += `<p><strong>Provinsi:</strong> ${address.state}</p>`;
            if (address.postcode) popupContent += `<p><strong>Kode Pos:</strong> ${address.postcode}</p>`;
        }
        popupContent += `<br><a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}" target="_blank">Lihat di OpenStreetMap</a>`;
        
        marker.bindPopup(popupContent).openPopup();
        map.fitBounds(poly.getBounds());
    }

    function clearMap() {
        if (currentMarker) {
            map.removeLayer(currentMarker);
            currentMarker = null;
        }
        if (currentPolygon) {
            map.removeLayer(currentPolygon);
            currentPolygon = null;
        }
    }

    function setSearchInfo(message, type) {
        searchInfo.textContent = message;
        searchInfo.className = `search-info ${type}`;
    }

    // --- 3. FITUR "LOKASI SAYA" ---
    findMeBtn.addEventListener('click', function() {
        if (!navigator.geolocation) {
            setSearchInfo("Browser Anda tidak mendukung fitur Geolocation.", 'error');
            return;
        }

        findMeBtn.disabled = true;
        findMeBtn.textContent = 'Mencari...';
        setSearchInfo('Mendeteksi lokasi Anda...', 'loading');

        navigator.geolocation.getCurrentPosition(success, error);

        function success(position) {
            const { latitude, longitude } = position.coords;
            
            clearMap();
            
            const userMarker = L.marker([latitude, longitude]).addTo(map);
            currentMarker = userMarker;
            userMarker.bindPopup('<b>Anda berada di sini!</b>').openPopup();
            map.setView([latitude, longitude], 16);

            findMeBtn.disabled = false;
            findMeBtn.innerHTML = '📍 Gunakan Lokasi Saya';
            setSearchInfo('Lokasi Anda berhasil ditemukan!', 'success');
        }

        function error(err) {
            findMeBtn.disabled = false;
            findMeBtn.innerHTML = '📍 Gunakan Lokasi Saya';
            let message = "Tidak dapat mendeteksi lokasi Anda.";
            if (err.code === err.PERMISSION_DENIED) {
                message = "Akses lokasi ditolak. Silakan aktifkan izin lokasi.";
            }
            setSearchInfo(message, 'error');
        }
    });

});