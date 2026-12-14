"use client";

import { useEffect, useState } from "react";
import type { PublicPortfolio } from "types/portfolioTypes";
import {
  Container,
  CopyLinkButton,
  FooterBar,
  FooterBottom,
  FooterHeading,
  FooterLinks,
  FooterLink,
} from "./Style";

type Props = {
  portfolio: PublicPortfolio;
  sharePath?: string;
};

/*
 * E-MAIL is always shown: it is part of the design.
 * LinkedIn, GitHub and CV are optional and appear once the student fills them in.
 * An empty e-mail gives a button that is not a link.
 */
const linkProps = (href: string | undefined, newTab = true) =>
  href
    ? { href, ...(newTab && { target: "_blank", rel: "noopener noreferrer" }) }
    : { as: "span" as const, "aria-disabled": true };

export const Footer = ({ portfolio, sharePath }: Props) => {
  const { contact } = portfolio.content;
  const { cvUrl } = contact;
  const [copied, setCopied] = useState(false);

  // After two seconds the button says "Copy portfolio link" again.
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyLink = async () => {
    if (!sharePath) return;
    // The canonical address, not the current URL with extra parameters.
    const url = new URL(sharePath, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // The browser blocked the clipboard; the link is still in the address bar.
    }
  };

  return (
    <FooterBar id="contact">
      <Container>
        <FooterHeading>Let&apos;s build something together.</FooterHeading>
        <FooterLinks>
          <FooterLink {...linkProps(contact.email && `mailto:${contact.email}`, false)} $primary>
            E-MAIL
          </FooterLink>
          {contact.linkedinUrl && (
            <FooterLink {...linkProps(contact.linkedinUrl)}>LinkedIn</FooterLink>
          )}
          {contact.githubUrl && (
            <FooterLink {...linkProps(contact.githubUrl)}>GitHub</FooterLink>
          )}
          {cvUrl && (
            <FooterLink {...linkProps(cvUrl)} data-accent>
              CV
            </FooterLink>
          )}
        </FooterLinks>
        <FooterBottom>
          <span>Portfolio made with Vefskólinn · {new Date().getFullYear()}</span>
          {sharePath && (
            // aria-live reads out "Link copied!"; the text stays the button's name.
            <CopyLinkButton type="button" onClick={copyLink} aria-live="polite">
              {copied ? "Link copied!" : "Copy portfolio link"}
            </CopyLinkButton>
          )}
        </FooterBottom>
      </Container>
    </FooterBar>
  );
};
