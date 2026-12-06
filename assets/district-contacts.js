import { db } from './firebase-config.js';
import { collection, onSnapshot } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const publicContacts = document.getElementById('public-district-contacts');
const footerContacts = document.getElementById('footer-district-contacts');
const districtContacts = collection(db, 'settings', 'district-administrator-contacts', 'contacts');

function readContact(documentSnapshot) {
    const data = documentSnapshot.data();
    const contact = {
        id: documentSnapshot.id,
        name: data.name,
        title: data.title,
        phone: data.phone,
        email: data.email,
        address: data.address
    };

    if (typeof contact.name !== 'string'
        || !contact.name.trim()
        || typeof contact.title !== 'string'
        || !contact.title.trim()
        || typeof contact.phone !== 'string'
        || typeof contact.email !== 'string'
        || typeof contact.address !== 'string'
        || (!contact.phone.trim() && !contact.email.trim())) {
        throw new Error(`Contact record ${contact.id} has invalid public details.`);
    }

    return contact;
}

function appendContactDetail(details, label, value, href = '') {
    if (!value) return;

    const row = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    if (href) {
        const link = document.createElement('a');
        link.href = href;
        link.textContent = value;
        description.append(link);
    } else {
        description.textContent = value;
    }
    row.append(term, description);
    details.append(row);
}

function createContactCard(contact, compact = false) {
    const card = document.createElement('article');
    card.className = compact ? 'footer-contact-card' : 'administrator-contact-card';

    const name = document.createElement('h3');
    name.textContent = contact.name;
    const title = document.createElement('p');
    title.className = compact ? 'footer-contact-title' : 'administrator-contact-title';
    title.textContent = contact.title;

    const details = document.createElement('dl');
    details.className = compact ? 'footer-contact-details' : 'administrator-contact-details';
    const phoneHref = contact.phone ? `tel:${contact.phone.replace(/[^0-9+*#]/g, '')}` : '';
    appendContactDetail(details, 'Phone', contact.phone, phoneHref);
    appendContactDetail(details, 'Email', contact.email, contact.email ? `mailto:${contact.email}` : '');
    appendContactDetail(details, 'Address', contact.address);

    card.append(name, title, details);
    return card;
}

function renderEmptyMessage(container, message) {
    const emptyMessage = document.createElement('p');
    emptyMessage.className = 'contact-empty';
    emptyMessage.textContent = message;
    container.replaceChildren(emptyMessage);
}

function renderContacts(contacts) {
    if (contacts.length === 0) {
        renderEmptyMessage(publicContacts, 'District administrator contact details have not been published yet.');
        renderEmptyMessage(footerContacts, 'District administrator contact details have not been published yet.');
        return;
    }

    const sortedContacts = [...contacts].sort((left, right) => left.name.localeCompare(right.name));
    publicContacts.replaceChildren(...sortedContacts.map((contact) => createContactCard(contact)));
    footerContacts.replaceChildren(...sortedContacts.map((contact) => createContactCard(contact, true)));
}

onSnapshot(districtContacts, (snapshot) => {
    try {
        renderContacts(snapshot.docs.map(readContact));
    } catch (error) {
        console.error('Unable to render district administrator contacts:', error);
        renderEmptyMessage(publicContacts, 'Contact information is temporarily unavailable.');
        renderEmptyMessage(footerContacts, 'Contact information is temporarily unavailable.');
    }
}, (error) => {
    console.error('Unable to load public district administrator contacts:', error);
    renderEmptyMessage(publicContacts, 'Contact information is temporarily unavailable.');
    renderEmptyMessage(footerContacts, 'Contact information is temporarily unavailable.');
});
