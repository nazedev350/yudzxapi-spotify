// script.js
async function getAccessToken() {
    try {
        const client_id = 'eafbc7b558274975be58df0026f22260';
        const client_secret = '79f20d1353954c968fda33a00aba5235';
        const basic = btoa(`${client_id}:${client_secret}`);
        const response = await axios.post('https://accounts.spotify.com/api/token', 'grant_type=client_credentials', {
            headers: {
                Authorization: `Basic ${basic}`,
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        });
        const data = response.data;
        return data.access_token;
    } catch (error) {
        console.error('Error getting Spotify access token:', error);
        throw 'An error occurred while obtaining Spotify access token.';
    }
}

async function spotifydl(url) {
    return new Promise(async (resolve, reject) => {
        try {
            const { data } = await axios.get(`https://api.siputzx.my.id/api/d/spotifyv2?url=${encodeURIComponent(url)}`);

            if (!data.status || !data.data) {
                return reject(new Error("Gagal mengambil data dari API"));
            }

            const result = {
                title: data.data.title,
                description: data.data.description,
                songTitle: data.data.songTitle,
                artist: data.data.artist,
                coverImage: data.data.coverImage,
                mp3DownloadLink: data.data.mp3DownloadLink,
                coverDownloadLink: data.data.coverDownloadLink
            };

            resolve(result);
        } catch (error) {
            reject(error);
        }
    });
}

async function searchSpotify(query) {
    try {
        const access_token = await getAccessToken();
        const response = await axios.get(`https://api.spotify.com/v1/search?q=${query}&type=track&limit=20`, {
            headers: {
                Authorization: `Bearer ${access_token}`,
            },
        });
        const data = response.data;
        const tracks = data.tracks.items.map(item => ({
            name: item.name,
            artists: item.artists.map(artist => artist.name).join(', '),
            popularity: item.popularity,
            link: item.external_urls.spotify,
            image: item.album.images[0].url,
            duration_ms: item.duration_ms,
        }));
        return tracks;
    } catch (error) {
        console.error('Error searching Spotify:', error);
        throw 'An error occurred while searching for songs on Spotify.';
    }
}

document.getElementById('searchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('query').value;
    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML = '<p>Searching...</p>';

    try {
        const tracks = await searchSpotify(query);
        resultsDiv.innerHTML = '';
        tracks.forEach(track => {
            const trackDiv = document.createElement('div');
            trackDiv.className = 'track';
            trackDiv.innerHTML = `
                <img src="${track.image}" alt="${track.name}">
                <div class="track-info">
                    <h3>${track.name}</h3>
                    <p>Artists: ${track.artists}</p>
                    <p>Popularity: ${track.popularity}</p>
                    <p>Duration: ${Math.floor(track.duration_ms / 60000)}:${((track.duration_ms % 60000) / 1000).toFixed(0).padStart(2, '0')}</p>
                </div>
                <button class="download-btn" data-url="${track.link}">Download</button>
            `;
            resultsDiv.appendChild(trackDiv);
        });

        // Add event listeners for download buttons
        document.querySelectorAll('.download-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const url = e.target.getAttribute('data-url');
                e.target.textContent = 'Process...';
                e.target.disabled = true;
                try {
                    const downloadData = await spotifydl(url);
                    // Create a download link for the MP3
                    const a = document.createElement('a');
                    a.href = downloadData.mp3DownloadLink;
                    a.download = `${downloadData.songTitle}.mp3`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    e.target.textContent = 'Success!';
                } catch (error) {
                    console.error('Download error:', error);
                    e.target.textContent = 'Error';
                    alert('Failed to download the song.');
                }
            });
        });
    } catch (error) {
        resultsDiv.innerHTML = `<p class="error">${error}</p>`;
    }
});