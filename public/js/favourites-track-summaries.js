(() => {
  const categoryDetails = new Map([
    ['HIT SINGLE', { label: 'HIT SINGLES', style: 'hue-outline-spinlite', dotStyle: 'hue-spinlite' }],
    ['NON-HIT SINGLE', { label: 'NON-HIT SINGLES', style: 'hue-outline-tanglite', dotStyle: 'hue-tanglite' }],
    ['NON-SINGLE', { label: 'NON-SINGLES', style: 'hue-outline-tanzlite', dotStyle: 'hue-tanzlite' }],
    ['REMIX', { label: 'REMIXES', style: 'hue-outline-chamlite', dotStyle: 'hue-chamlite' }],
    ['REMIX / EDIT', { label: 'REMIXES / EDITS', style: 'hue-outline-chamlite', dotStyle: 'hue-chamlite' }],
    ['INSTRUMENTAL', { label: 'INSTRUMENTALS', style: 'hue-outline-emerlite', dotStyle: 'hue-emerlite' }],
    ['TBC', { label: 'TO BE CLASSIFIED', style: 'text-muted', dotStyle: 'track-year-dot-unknown' }]
  ]);

  const yearSummary = document.getElementById('track-year-summary');
  const artistSummary = document.getElementById('track-artist-summary');
  const startYear = Number(yearSummary?.dataset.startYear);
  const minArtistTracks = Number(artistSummary?.dataset.minTracks ?? 2);
  const configuredCategories = yearSummary?.dataset.categories
    ?.split('|')
    .map(label => label.trim());

  if (!yearSummary || !artistSummary || !Number.isInteger(startYear) || !configuredCategories?.length ||
      !Number.isInteger(minArtistTracks) || minArtistTracks < 2) {
    console.error('Track summaries require year and artist containers, a start year, category labels, and a minimum artist count of at least two.');
  } else {
    const categories = configuredCategories.map(label => {
      const category = categoryDetails.get(label);
      if (!category) throw new Error(`Unknown track summary category: ${label}`);
      return { cardLabel: label, ...category };
    });
    const categoryCounts = new Map(categories.map(category => [category.cardLabel, 0]));
    const tableCategories = [
      ...['HIT SINGLE', 'INSTRUMENTAL', 'NON-HIT SINGLE', 'NON-SINGLE']
        .map(label => categories.find(category => category.cardLabel === label)),
      categories.find(category => category.cardLabel === 'REMIX' || category.cardLabel === 'REMIX / EDIT')
    ];
    const yearTracks = new Map(Array.from({ length: 10 }, (_, index) => [String(startYear + index), []]));
    const artistCounts = new Map();
    const otherYears = [];
    const trackCards = document.querySelectorAll('#top-tracks ol.boxed > li');

    trackCards.forEach(card => {
      const cardCategories = new Set(
        Array.from(card.querySelectorAll('.badge'), badge =>
          badge.textContent.trim().toUpperCase().replace(/\*+$/, '')
        )
      );

      cardCategories.forEach(label => {
        if (categoryCounts.has(label)) {
          categoryCounts.set(label, categoryCounts.get(label) + 1);
        } else {
          console.warn('Unrecognised track category:', label);
        }
      });

      const yearText = card.querySelector('.mt-1.text-muted')?.textContent.trim();
      const year = yearText?.match(/^\d{4}\b/)?.[0];
      const dotCategories = Array.from(cardCategories, label =>
        categoryCounts.has(label) ? categoryDetails.get(label) : { label: `Unknown category: ${label}`, dotStyle: 'track-year-dot-unknown' }
      ).sort((a, b) => a.label.localeCompare(b.label));
      if (!dotCategories.length) {
        console.warn('Missing track category:', card);
        dotCategories.push({ label: 'Unknown category', dotStyle: 'track-year-dot-unknown' });
      }
      if (yearTracks.has(year)) {
        yearTracks.get(year).push(dotCategories);
      } else {
        otherYears.push(dotCategories);
        if (!year) console.warn('Missing or invalid track year:', card);
      }

      const credit = card.querySelector('p')?.textContent.trim();
      if (credit) {
        new Set(credit.split(',').map(artist => artist.trim())).forEach(artist => {
          if (artist) artistCounts.set(artist, (artistCounts.get(artist) || 0) + 1);
        });
      } else {
        console.warn('Missing track artist:', card);
      }
    });

    function addChip(container, count, style) {
      const chip = document.createElement('span');
      chip.className = 'badge badge-sm' + (style ? ' ' + style : '');
      chip.textContent = String(count);
      container.appendChild(chip);
    }

    const table = document.createElement('table');
    table.className = 'table table-striped table-hover track-year-table';
    table.setAttribute('aria-label', 'Tracks by year and category');
    const head = document.createElement('thead');
    const header = document.createElement('tr');
    ['Year', ...tableCategories.map(category => category?.label || ''), 'Year total', 'Tracks'].forEach(text => {
      const cell = document.createElement('th');
      cell.setAttribute('scope', 'col');
      cell.textContent = text;
      header.appendChild(cell);
    });
    head.appendChild(header);
    table.appendChild(head);
    const body = document.createElement('tbody');
    table.appendChild(body);
    yearSummary.appendChild(table);

    function addYearRow(year, tracks, showDots = true) {
      const count = tracks.length;
      const row = document.createElement('tr');
      row.className = 'track-year-row';
      const breakdown = new Map();
      tracks.forEach(track => track.forEach(category => {
        breakdown.set(category.label, (breakdown.get(category.label) || 0) + 1);
      }));
      const label = document.createElement('th');
      label.setAttribute('scope', 'row');
      label.textContent = year;
      row.appendChild(label);
      tableCategories.forEach(category => {
        const cell = document.createElement('td');
        if (category) addChip(cell, breakdown.get(category.label) || 0, category.style);
        row.appendChild(cell);
      });
      const total = document.createElement('td');
      total.className = 'track-summary-count';
      total.textContent = String(count);
      const dotCell = document.createElement('td');
      if (showDots) {
        const dots = document.createElement('div');
        dots.className = 'track-year-dots';
        dots.setAttribute('aria-hidden', 'true');
        tracks.sort((a, b) => a.map(category => category.label).join('\u0000')
          .localeCompare(b.map(category => category.label).join('\u0000')));
        tracks.forEach(track => {
          const dot = document.createElement('span');
          dot.className = 'track-year-dot';
          track.forEach(category => {
            const segment = document.createElement('span');
            segment.className = `track-year-dot-segment ${category.dotStyle}`;
            dot.appendChild(segment);
          });
          dots.appendChild(dot);
        });
        dotCell.appendChild(dots);
      }
      row.appendChild(total);
      row.appendChild(dotCell);
      body.appendChild(row);
    }

    addYearRow('Total', [...yearTracks.values()].flat().concat(otherYears), false);
    yearTracks.forEach((tracks, year) => addYearRow(year, tracks));
    if (otherYears.length) addYearRow('Other / unknown', otherYears);

    const artistsByCount = new Map();
    Array.from(artistCounts)
      .filter(([, count]) => count >= minArtistTracks)
      .sort(([artistA, countA], [artistB, countB]) => countB - countA || artistA.localeCompare(artistB))
      .forEach(([artist, count]) => {
        if (!artistsByCount.has(count)) artistsByCount.set(count, []);
        artistsByCount.get(count).push(artist);
      });

    const artistHeading = document.createElement('h3');
    artistHeading.className = 'fs-6';
    artistHeading.textContent = 'Most tracks per artist';
    artistSummary.appendChild(artistHeading);

    artistsByCount.forEach((artists, count) => {
      const row = document.createElement('div');
      row.className = 'track-artist-row';
      const total = document.createElement('span');
      total.className = 'track-artist-count shade-50';
      total.textContent = String(count);
      const names = document.createElement('div');
      names.className = 'track-artist-names';
      names.textContent = artists.join('; ');
      row.appendChild(total);
      row.appendChild(names);
      artistSummary.appendChild(row);
    });
  }
})();
