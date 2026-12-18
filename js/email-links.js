// Decode the email links if the hosting proxy obfuscates them again in transit.
for (const element of document.querySelectorAll('[data-cfemail]')) {
 const hex=element.getAttribute('data-cfemail'),key=parseInt(hex.slice(0,2),16);
 const email=(hex.slice(2).match(/../g)||[]).map(pair=>String.fromCharCode(parseInt(pair,16)^key)).join('');
 element.textContent=email;
 const link=element.closest('a');if(link)link.href='mailto:'+email;
}
