import { SiteScriptsConfig } from '@/types';

export interface InjectedNodeDescriptor {
  id: string;
  tag: 'script' | 'meta' | 'style' | 'raw-html';
  placement: 'head' | 'body_end';
  src?: string;
  inlineCode?: string;
  attrs?: Record<string, string>;
  rawHtml?: string;
}

const cleanToken = (val?: string, pattern?: RegExp): string | undefined => {
  const trimmed = (val || '').trim();
  if (!trimmed) return undefined;
  if (pattern && !pattern.test(trimmed)) return undefined;
  return trimmed;
};

export const buildInjectedDescriptors = (
  config: SiteScriptsConfig | undefined,
  currentPath: string
): InjectedNodeDescriptor[] => {
  if (!config || !config.scriptsEnabled) return [];
  if ((currentPath || '').startsWith('/admin')) return [];

  const nodes: InjectedNodeDescriptor[] = [];

  // Verification meta tags
  const vm = config.verificationMeta || {};
  if (vm.google?.trim()) {
    nodes.push({
      id: 'bl-verify-google',
      tag: 'meta',
      placement: 'head',
      attrs: { name: 'google-site-verification', content: vm.google.trim() },
    });
  }
  if (vm.torob?.trim()) {
    nodes.push({
      id: 'bl-verify-torob',
      tag: 'meta',
      placement: 'head',
      attrs: { name: 'torob-domain-verification', content: vm.torob.trim() },
    });
  }
  if (vm.emalls?.trim()) {
    nodes.push({
      id: 'bl-verify-emalls',
      tag: 'meta',
      placement: 'head',
      attrs: { name: 'emalls-site-verification', content: vm.emalls.trim() },
    });
  }
  if (vm.customName?.trim() && vm.customContent?.trim()) {
    nodes.push({
      id: 'bl-verify-custom',
      tag: 'meta',
      placement: 'head',
      attrs: {
        name: vm.customName.trim(),
        content: vm.customContent.trim(),
      },
    });
  }

  // Google Tag Manager
  const gtmId = cleanToken(config.gtmId, /^GTM-[A-Z0-9_-]{3,20}$/i);
  if (gtmId) {
    nodes.push({
      id: 'bl-gtm-script',
      tag: 'script',
      placement: 'head',
      inlineCode: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
    });
  }

  // Google Analytics 4
  const ga4Id = cleanToken(config.ga4Id, /^G-[A-Z0-9_-]{4,20}$/i);
  if (ga4Id) {
    nodes.push({
      id: 'bl-ga4-loader',
      tag: 'script',
      placement: 'head',
      src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`,
      attrs: { async: 'true' },
    });
    nodes.push({
      id: 'bl-ga4-init',
      tag: 'script',
      placement: 'head',
      inlineCode: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');`,
    });
  }

  // Microsoft Clarity
  const clarityId = cleanToken(config.clarityId, /^[a-z0-9]{5,24}$/i);
  if (clarityId) {
    nodes.push({
      id: 'bl-clarity-script',
      tag: 'script',
      placement: 'head',
      inlineCode: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId}");`,
    });
  }

  // Live Chat Widget
  const chatId = cleanToken(config.chatWidgetId, /^[a-zA-Z0-9_-]{4,64}$/);
  if (config.chatProvider === 'raychat' && chatId) {
    nodes.push({
      id: 'bl-chat-raychat',
      tag: 'script',
      placement: 'body_end',
      src: `https://app.raychat.io/scripts/js/${encodeURIComponent(chatId)}`,
      attrs: { async: 'true' },
    });
  } else if (config.chatProvider === 'goftino' && chatId) {
    nodes.push({
      id: 'bl-chat-goftino',
      tag: 'script',
      placement: 'body_end',
      inlineCode: `!function(){var i="${chatId}",a=window,d=document;function g(){var g=d.createElement("script"),s="https://www.goftino.com/widget/"+i,l=localStorage.getItem("goftino_"+i);g.async=!0,g.src=l?s+"?o="+l:s;d.getElementsByTagName("head")[0].appendChild(g);}"complete"===d.readyState?g():a.attachEvent?a.attachEvent("onload",g):a.addEventListener("load",g,!1);}();`,
    });
  } else if (config.chatProvider === 'crisp' && chatId) {
    nodes.push({
      id: 'bl-chat-crisp',
      tag: 'script',
      placement: 'body_end',
      inlineCode: `window.$crisp=[];window.CRISP_WEBSITE_ID="${chatId}";(function(){var d=document,s=d.createElement("script");s.src="https://client.crisp.chat/l.js";s.async=1;d.getElementsByTagName("head")[0].appendChild(s);})();`,
    });
  }

  // Scoped Custom CSS
  if (config.customCss?.trim()) {
    const safeCss = config.customCss.slice(0, 20000).replace(/<\/style/gi, '');
    nodes.push({
      id: 'bl-custom-css',
      tag: 'style',
      placement: 'head',
      inlineCode: safeCss,
    });
  }

  // Custom Head HTML
  if (config.customHeadHtml?.trim()) {
    nodes.push({
      id: 'bl-custom-head-html',
      tag: 'raw-html',
      placement: 'head',
      rawHtml: config.customHeadHtml,
    });
  }

  // Custom Body End HTML
  if (config.customBodyEndHtml?.trim()) {
    nodes.push({
      id: 'bl-custom-body-html',
      tag: 'raw-html',
      placement: 'body_end',
      rawHtml: config.customBodyEndHtml,
    });
  }

  return nodes;
};

export const cleanupInjectedScripts = (): void => {
  if (typeof document === 'undefined') return;
  document
    .querySelectorAll('[data-bl-injected="1"]')
    .forEach((node) => node.parentNode?.removeChild(node));
};

export const mountInjectedScripts = (
  config: SiteScriptsConfig | undefined,
  currentPath: string
): (() => void) => {
  cleanupInjectedScripts();
  if (typeof document === 'undefined') return () => {};

  const descriptors = buildInjectedDescriptors(config, currentPath);
  for (const desc of descriptors) {
    const container = desc.placement === 'body_end' ? document.body : document.head;

    if (desc.tag === 'raw-html' && desc.rawHtml) {
      const tpl = document.createElement('template');
      tpl.innerHTML = desc.rawHtml;
      Array.from(tpl.content.childNodes).forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          const elem = child as HTMLElement;
          if (elem.tagName.toLowerCase() === 'script') {
            const scriptEl = document.createElement('script');
            Array.from(elem.attributes).forEach((attr) =>
              scriptEl.setAttribute(attr.name, attr.value)
            );
            scriptEl.textContent = elem.textContent || '';
            scriptEl.setAttribute('data-bl-injected', '1');
            container.appendChild(scriptEl);
          } else {
            elem.setAttribute('data-bl-injected', '1');
            container.appendChild(elem);
          }
        }
      });
      continue;
    }

    const el = document.createElement(desc.tag === 'raw-html' ? 'div' : desc.tag);
    el.id = desc.id;
    el.setAttribute('data-bl-injected', '1');
    if (desc.src) el.setAttribute('src', desc.src);
    if (desc.attrs) {
      Object.entries(desc.attrs).forEach(([k, v]) => el.setAttribute(k, v));
    }
    if (desc.inlineCode) {
      el.textContent = desc.inlineCode;
    }
    container.appendChild(el);
  }

  return cleanupInjectedScripts;
};
