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
 * Every button is always shown: they are part of the design.
 * A field the student left empty gives a button that is not a link.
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
          <FooterLink {...linkProps(contact.linkedinUrl)}>LinkedIn</FooterLink>
          <FooterLink {...linkProps(contact.githubUrl)}>GitHub</FooterLink>
          <FooterLink {...linkProps(cvUrl)} data-accent>
            CV
          </FooterLink>
        </FooterLinks>
        <FooterBottom>
          Portfolio made with Vefskólinn · {new Date().getFullYear()}
        </FooterBottom>
      </Container>
    </FooterBar>
  );
};
