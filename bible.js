// BibleEra Explorer — book navigation for the 66-book Protestant Bible.
const books = [["Genesis",50],["Exodus",40],["Leviticus",27],["Numbers",36],["Deuteronomy",34],["Joshua",24],["Judges",21],["Ruth",4],["1 Samuel",31],["2 Samuel",24],["1 Kings",22],["2 Kings",25],["1 Chronicles",29],["2 Chronicles",36],["Ezra",10],["Nehemiah",13],["Esther",10],["Job",42],["Psalms",150],["Proverbs",31],["Ecclesiastes",12],["Song of Solomon",8],["Isaiah",66],["Jeremiah",52],["Lamentations",5],["Ezekiel",48],["Daniel",12],["Hosea",14],["Joel",3],["Amos",9],["Obadiah",1],["Jonah",4],["Micah",7],["Nahum",3],["Habakkuk",3],["Zephaniah",3],["Haggai",2],["Zechariah",14],["Malachi",4],["Matthew",28],["Mark",16],["Luke",24],["John",21],["Acts",28],["Romans",16],["1 Corinthians",16],["2 Corinthians",13],["Galatians",6],["Ephesians",6],["Philippians",4],["Colossians",4],["1 Thessalonians",5],["2 Thessalonians",3],["1 Timothy",6],["2 Timothy",4],["Titus",3],["Philemon",1],["Hebrews",13],["James",5],["1 Peter",5],["2 Peter",3],["1 John",5],["2 John",1],["3 John",1],["Jude",1],["Revelation",22]];
const translation = document.querySelector('#translation');
const book = document.querySelector('#book');
const chapter = document.querySelector('#chapter');
const content = document.querySelector('#bible-content');
const readButton = document.querySelector('#readButton');
const previousButton = document.querySelector('#previous-chapter');
const nextButton = document.querySelector('#next-chapter');
let requestCounter = 0;

books.forEach(([name]) => {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  book.append(option);
});

function chapterCount() {
  return books.find(([name]) => name === book.value)?.[1] ?? 1;
}
function updateChapters(preferred = 1) {
  chapter.replaceChildren();
  for (let number = 1; number <= chapterCount(); number++) {
    const option = document.createElement('option');
    option.value = number;
    option.textContent = number;
    chapter.append(option);
  }
  chapter.value = String(Math.min(Math.max(Number(preferred) || 1, 1), chapterCount()));
  updatePager();
}
function updatePager() {
  const index = books.findIndex(([name]) => name === book.value);
  previousButton.disabled = index === 0 && Number(chapter.value) === 1;
  nextButton.disabled = index === books.length - 1 && Number(chapter.value) === chapterCount();
}
function updateAddress() {
  const query = new URLSearchParams({book: book.value, chapter: chapter.value, translation: translation.value});
  history.replaceState(null, '', location.pathname + '?' + query.toString());
}
async function readBible() {
  const currentRequest = ++requestCounter;
  const reference = book.value + ' ' + chapter.value;
  updateAddress();
  updatePager();
  const title = document.createElement('h2');
  title.textContent = reference;
  content.replaceChildren(title);
  if (translation.value === 'rvr1960') {
    const message = document.createElement('p');
    message.textContent = 'Reina-Valera 1960 is copyrighted. You can read this passage on Bible Gateway:';
    const link = document.createElement('a');
    const target = new URL('https://www.biblegateway.com/passage/');
    target.searchParams.set('search', reference);
    target.searchParams.set('version', 'RVR1960');
    link.href = target.toString();
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'reader-external';
    link.textContent = 'Read ' + reference + ' in Reina-Valera 1960 ↗';
    content.append(message, link);
    content.setAttribute('aria-busy', 'false');
    return;
  }
  const loading = document.createElement('p');
  loading.textContent = 'Loading chapter…';
  content.append(loading);
  content.setAttribute('aria-busy', 'true');
  readButton.disabled = true;
  try {
    const endpoint = 'https://bible-api.com/' + encodeURIComponent(reference) + '?translation=' + encodeURIComponent(translation.value);
    const response = await fetch(endpoint);
    if (!response.ok) throw new Error('Chapter service unavailable');
    const data = await response.json();
    if (!Array.isArray(data.verses) || !data.verses.length) throw new Error('No verses returned');
    if (currentRequest !== requestCounter) return;
    content.replaceChildren(title);
    data.verses.forEach(verse => {
      const p = document.createElement('p');
      const number = document.createElement('strong');
      number.textContent = String(verse.verse) + ' ';
      p.append(number, document.createTextNode(verse.text));
      content.append(p);
    });
  } catch (error) {
    if (currentRequest !== requestCounter) return;
    loading.textContent = 'The chapter could not be loaded. Check your connection and try again.';
  } finally {
    if (currentRequest === requestCounter) {
      content.setAttribute('aria-busy', 'false');
      readButton.disabled = false;
    }
  }
}
function moveChapter(direction) {
  const index = books.findIndex(([name]) => name === book.value);
  const number = Number(chapter.value);
  if (direction === 1 && number === chapterCount() && index < books.length - 1) {
    book.value = books[index + 1][0];
    updateChapters(1);
  } else if (direction === -1 && number === 1 && index > 0) {
    book.value = books[index - 1][0];
    updateChapters(books[index - 1][1]);
  } else {
    chapter.value = String(number + direction);
  }
  readBible();
}
book.addEventListener('change', () => updateChapters());
chapter.addEventListener('change', updatePager);
translation.addEventListener('change', readBible);
readButton.addEventListener('click', readBible);
previousButton.addEventListener('click', () => moveChapter(-1));
nextButton.addEventListener('click', () => moveChapter(1));
const params = new URLSearchParams(location.search);
const requestedBook = params.get('book');
if (requestedBook && books.some(([name]) => name === requestedBook)) book.value = requestedBook;
if (['web', 'kjv', 'rvr1960'].includes(params.get('translation'))) translation.value = params.get('translation');
updateChapters(params.get('chapter') || 1);
if (params.has('book')) readBible();
