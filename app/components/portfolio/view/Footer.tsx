"use client";

import type { PublicPortfolio } from "types/portfolioTypes";
import {
  Container,
  FooterBar,
  FooterBottom,
  FooterHeading,
  FooterLinks,
  FooterLink,
} from "./Style";

type Props = {
  portfolio: PublicPortfolio;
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

export const Footer = ({ portfolio }: Props) => {
  const { contact } = portfolio.content;
  const { cvUrl } = contact;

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
          Portfolio made with Vefskólinn · {new Date().getFullYear()}
        </FooterBottom>
      </Container>
    </FooterBar>
  );
};
