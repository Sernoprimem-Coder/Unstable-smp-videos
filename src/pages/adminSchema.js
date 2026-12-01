// What can be edited for each kind of data. type: text | textarea | date | number | bool | tags | ids (many of another kind) | ref (one of another kind)
const today = () => new Date().toISOString().slice(0, 10);

export const labelOf = (name, r) => {
  if (name === 'summaries') return (r.summary || r.id || '').slice(0, 70);
  return (['videos', 'wiki', 'updates', 'arcs', 'events'].includes(name) ? r.title : r.name) || r.id;
};

export const SCHEMAS = {
  videos: {
    label: 'Videos', single: 'video', title: 'title',
    sub: (r, L) => `${L.creators.find((c) => c.id === r.creatorId)?.name || r.creatorId || '—'} · ${r.uploadDate || 'no date'}`,
    blank: () => ({ id: '', legacyId: '', title: '', creatorId: '', uploadDate: today(), duration: '', thumbnail: '', arcIds: [], tags: [], summaryId: '', description: '', sourceUrl: '', verified: true, manual: true }),
    fields: [
      { k: 'title', label: 'Title', type: 'text' },
      { k: 'creatorId', label: 'Creator', type: 'ref', ref: 'creators' },
      { k: 'uploadDate', label: 'Upload date', type: 'date' },
      { k: 'duration', label: 'Length (like 24:10)', type: 'text' },
      { k: 'arcIds', label: 'Categories (story arcs)', type: 'ids', ref: 'arcs' },
      { k: 'tags', label: 'Tags', type: 'tags' },
      { k: 'season', label: 'Season', type: 'text' },
      { k: 'storyDate', label: 'Story date', type: 'text' },
      { k: 'description', label: 'Description', type: 'textarea' },
      { k: 'sourceUrl', label: 'YouTube link', type: 'text' },
      { k: 'thumbnail', label: 'Thumbnail link (empty = YouTube thumbnail)', type: 'text' },
      { k: 'verified', label: 'Verified', type: 'bool' },
    ],
  },
  arcs: {
    label: 'Categories', single: 'category', title: 'title',
    sub: (r, L) => `${L.videos.filter((v) => (v.arcIds || []).includes(r.id)).length} videos`,
    blank: () => ({ id: '', title: '', description: '', startDate: '', endDate: '', featured: false, characterIds: [], locationIds: [], eventIds: [] }),
    fields: [
      { k: 'title', label: 'Name', type: 'text' },
      { k: 'description', label: 'Description', type: 'textarea' },
      { k: 'startDate', label: 'Starts', type: 'date' },
      { k: 'endDate', label: 'Ends', type: 'date' },
      { k: 'featured', label: 'Show on the home page', type: 'bool' },
      { k: 'characterIds', label: 'Characters', type: 'ids', ref: 'characters' },
      { k: 'locationIds', label: 'Locations', type: 'ids', ref: 'locations' },
      { k: 'eventIds', label: 'Events', type: 'ids', ref: 'events' },
    ],
  },
  characters: {
    label: 'Characters', single: 'character', title: 'name',
    sub: (r) => (r.affiliations || []).join(', ') || (r.description || '').slice(0, 60),
    blank: () => ({ id: '', name: '', description: '', affiliations: [], image: '', imageSource: '', arcIds: [], relationships: [], verified: true, source: '' }),
    fields: [
      { k: 'name', label: 'Name', type: 'text' },
      { k: 'description', label: 'Description', type: 'textarea', rows: 5 },
      { k: 'affiliations', label: 'Groups / sides', type: 'tags' },
      { k: 'arcIds', label: 'Categories', type: 'ids', ref: 'arcs' },
      { k: 'image', label: 'Picture link', type: 'text' },
      { k: 'imageSource', label: 'Picture credit', type: 'text' },
      { k: 'source', label: 'Source', type: 'text' },
      { k: 'verified', label: 'Verified', type: 'bool' },
    ],
  },
  creators: {
    label: 'Creators', single: 'creator', title: 'name',
    sub: (r) => r.handle || '',
    blank: () => ({ id: '', name: '', channelId: '', channelUrl: '', description: '', avatar: '', verified: true, handle: '', banner: '' }),
    fields: [
      { k: 'name', label: 'Name', type: 'text' },
      { k: 'handle', label: 'YouTube handle (like @name)', type: 'text' },
      { k: 'channelUrl', label: 'Channel link', type: 'text' },
      { k: 'channelId', label: 'Channel id', type: 'text' },
      { k: 'description', label: 'Description', type: 'textarea' },
      { k: 'avatar', label: 'Picture (file or link)', type: 'text' },
      { k: 'banner', label: 'Banner (file or link)', type: 'text' },
      { k: 'verified', label: 'Verified', type: 'bool' },
    ],
  },
  wiki: {
    label: 'Wiki', single: 'wiki page', title: 'title',
    sub: (r) => r.category || '',
    blank: () => ({ id: '', title: '', category: '', summary: '', body: '', official: false, pageTitle: '', characterIds: [], arcIds: [], videoIds: [], sources: [] }),
    fields: [
      { k: 'title', label: 'Title', type: 'text' },
      { k: 'category', label: 'Wiki category (like Creator, Mechanic)', type: 'text' },
      { k: 'summary', label: 'Short summary', type: 'textarea', rows: 3 },
      { k: 'body', label: 'Full text', type: 'textarea', rows: 10 },
      { k: 'official', label: 'Official page', type: 'bool' },
      { k: 'characterIds', label: 'Characters', type: 'ids', ref: 'characters' },
      { k: 'arcIds', label: 'Categories', type: 'ids', ref: 'arcs' },
      { k: 'videoIds', label: 'Videos', type: 'ids', ref: 'videos' },
    ],
  },
  locations: {
    label: 'Locations', single: 'location', title: 'name',
    sub: (r) => r.mapId || '',
    blank: () => ({ id: '', name: '', description: '', mapId: '', landmarks: [], arcIds: [], characterIds: [], sourceUrl: '' }),
    fields: [
      { k: 'name', label: 'Name', type: 'text' },
      { k: 'description', label: 'Description', type: 'textarea' },
      { k: 'mapId', label: 'Map', type: 'ref', ref: 'maps' },
      { k: 'landmarks', label: 'Landmarks', type: 'tags' },
      { k: 'arcIds', label: 'Categories', type: 'ids', ref: 'arcs' },
      { k: 'characterIds', label: 'Characters', type: 'ids', ref: 'characters' },
      { k: 'sourceUrl', label: 'Source link', type: 'text' },
    ],
  },
  maps: {
    label: 'Maps', single: 'map', title: 'name',
    sub: (r) => (r.description || '').slice(0, 60),
    blank: () => ({ id: '', name: '', description: '', image: '', sourceUrl: '' }),
    fields: [
      { k: 'name', label: 'Name', type: 'text' },
      { k: 'description', label: 'Description', type: 'textarea' },
      { k: 'image', label: 'Image (file or link)', type: 'text' },
      { k: 'sourceUrl', label: 'Source link', type: 'text' },
    ],
  },
  summaries: {
    label: 'Summaries', single: 'summary', title: 'summary', titleRequired: false,
    sub: (r, L) => L.videos.find((v) => v.id === r.videoId)?.title || r.videoId || '',
    blank: () => ({ id: '', videoId: '', summary: '', summaryAr: '', importantEvents: [], characterIds: [], locationIds: [], auto: false, source: '' }),
    fields: [
      { k: 'videoId', label: 'Video', type: 'ref', ref: 'videos' },
      { k: 'summary', label: 'Summary (English)', type: 'textarea', rows: 5 },
      { k: 'summaryAr', label: 'Summary (Arabic)', type: 'textarea', rows: 5 },
      { k: 'importantEvents', label: 'Important events', type: 'tags' },
      { k: 'characterIds', label: 'Characters', type: 'ids', ref: 'characters' },
      { k: 'locationIds', label: 'Locations', type: 'ids', ref: 'locations' },
    ],
  },
  updates: {
    label: 'Updates', single: 'update', title: 'title',
    sub: (r) => `${r.date || ''} · ${r.type || ''}`,
    blank: () => ({ id: '', date: today(), type: 'archive', title: '', description: '', videoIds: [] }),
    fields: [
      { k: 'title', label: 'Title', type: 'text' },
      { k: 'date', label: 'Date', type: 'date' },
      { k: 'type', label: 'Type (archive, video, ...)', type: 'text' },
      { k: 'description', label: 'Text', type: 'textarea' },
      { k: 'videoIds', label: 'Videos', type: 'ids', ref: 'videos' },
    ],
  },
  events: {
    label: 'Events', single: 'event', title: 'title',
    sub: (r) => r.date || '',
    blank: () => ({ id: '', title: '', description: '', date: '', arcIds: [], characterIds: [], locationIds: [], videoIds: [] }),
    fields: [
      { k: 'title', label: 'Title', type: 'text' },
      { k: 'description', label: 'Description', type: 'textarea' },
      { k: 'date', label: 'Date', type: 'date' },
      { k: 'arcIds', label: 'Categories', type: 'ids', ref: 'arcs' },
      { k: 'characterIds', label: 'Characters', type: 'ids', ref: 'characters' },
      { k: 'locationIds', label: 'Locations', type: 'ids', ref: 'locations' },
      { k: 'videoIds', label: 'Videos', type: 'ids', ref: 'videos' },
    ],
  },
};
export const TAB_ORDER = ['videos', 'arcs', 'characters', 'creators', 'wiki', 'locations', 'maps', 'summaries', 'updates', 'events'];
