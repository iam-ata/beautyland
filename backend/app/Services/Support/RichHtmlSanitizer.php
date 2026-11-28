<?php

declare(strict_types=1);

namespace App\Services\Support;

use DOMDocument;
use DOMElement;
use DOMNode;

final readonly class RichHtmlSanitizer
{
    /**
     * @var list<string>
     */
    private const BLOCKED_ELEMENTS = [
        'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math',
        'form', 'input', 'textarea', 'button', 'select', 'option',
        'meta', 'link', 'base', 'template',
    ];

    /**
     * @var list<string>
     */
    private const ALLOWED_TAGS = [
        'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark',
        'small', 'sub', 'sup', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'hr',
        'a', 'img', 'figure', 'figcaption',
        'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
        'div', 'span',
    ];

    /**
     * @var list<string>
     */
    private const ALLOWED_ATTRS = [
        'href', 'src', 'alt', 'title', 'width', 'height',
        'target', 'rel', 'colspan', 'rowspan', 'dir', 'lang',
    ];

    public static function sanitize(?string $html): string
    {
        if ($html === null || trim($html) === '') {
            return '';
        }

        if (! class_exists(DOMDocument::class)) {
            return strip_tags($html, '<p><br><strong><b><em><i><ul><ol><li><a>');
        }

        $previousState = libxml_use_internal_errors(true);

        try {
            $dom = new DOMDocument('1.0', 'UTF-8');
            $wrapped = '<?xml encoding="UTF-8"><div id="bl-sanitize-root">'.$html.'</div>';
            $dom->loadHTML($wrapped, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);

            $root = $dom->getElementById('bl-sanitize-root');
            if ($root === null) {
                return '';
            }

            self::cleanNodeChildren($root, $dom);

            $result = '';
            foreach ($root->childNodes as $child) {
                $saved = $dom->saveHTML($child);
                if (is_string($saved)) {
                    $result .= $saved;
                }
            }

            return trim($result);
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previousState);
        }
    }

    public static function sanitizeUrl(?string $url, bool $allowRelative = true): ?string
    {
        if ($url === null) {
            return null;
        }

        $trimmed = trim(html_entity_decode($url, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        $normalized = preg_replace('/[\x00-\x20\x7f]+/', '', $trimmed) ?? '';
        if ($normalized === '') {
            return null;
        }

        if (str_starts_with($normalized, '//')) {
            return null;
        }

        if ($allowRelative && (str_starts_with($normalized, '/') || str_starts_with($normalized, '#'))) {
            return $trimmed;
        }

        $scheme = parse_url($normalized, PHP_URL_SCHEME);
        if (! is_string($scheme)) {
            return null;
        }

        $lowerScheme = strtolower($scheme);
        if (! in_array($lowerScheme, ['http', 'https'], true)) {
            return null;
        }

        return filter_var($trimmed, FILTER_VALIDATE_URL) !== false ? $trimmed : null;
    }

    private static function cleanNodeChildren(DOMNode $parent, DOMDocument $dom): void
    {
        $children = [];
        foreach ($parent->childNodes as $child) {
            $children[] = $child;
        }

        foreach ($children as $child) {
            if ($child->nodeType === XML_COMMENT_NODE) {
                $parent->removeChild($child);

                continue;
            }

            if (! $child instanceof DOMElement) {
                continue;
            }

            $tag = strtolower($child->tagName);

            if (in_array($tag, self::BLOCKED_ELEMENTS, true)) {
                $parent->removeChild($child);

                continue;
            }

            self::cleanNodeChildren($child, $dom);

            if (! in_array($tag, self::ALLOWED_TAGS, true)) {
                while ($child->firstChild !== null) {
                    $parent->insertBefore($child->firstChild, $child);
                }
                $parent->removeChild($child);

                continue;
            }

            self::cleanAttributes($child, $tag);
        }
    }

    private static function cleanAttributes(DOMElement $element, string $tag): void
    {
        $attrNames = [];
        if ($element->hasAttributes()) {
            foreach ($element->attributes as $attr) {
                $attrNames[] = $attr->nodeName;
            }
        }

        foreach ($attrNames as $name) {
            $lower = strtolower($name);
            if (str_starts_with($lower, 'on') || ! in_array($lower, self::ALLOWED_ATTRS, true)) {
                $element->removeAttribute($name);

                continue;
            }

            if ($lower === 'href') {
                if ($tag !== 'a') {
                    $element->removeAttribute($name);

                    continue;
                }

                $safe = self::sanitizeUrl($element->getAttribute($name));
                if ($safe === null) {
                    $element->removeAttribute($name);
                } else {
                    $element->setAttribute('href', $safe);
                }
            } elseif ($lower === 'src') {
                if ($tag !== 'img') {
                    $element->removeAttribute($name);

                    continue;
                }

                $safe = self::sanitizeUrl($element->getAttribute($name));
                if ($safe === null) {
                    $element->removeAttribute($name);
                } else {
                    $element->setAttribute('src', $safe);
                }
            } elseif ($lower === 'target') {
                $target = $element->getAttribute($name);
                if ($target === '_blank') {
                    $element->setAttribute('rel', 'noopener noreferrer');
                } elseif (! in_array($target, ['_self'], true)) {
                    $element->removeAttribute($name);
                }
            }
        }
    }
}
