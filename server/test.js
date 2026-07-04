const ytSearch = require('yt-search');
ytSearch('rick roll').then(r => console.log(JSON.stringify(r.videos[0], null, 2)));
