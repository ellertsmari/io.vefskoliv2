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

export const Footer = ({ portfolio }: Props) => {
  const { contact } = portfolio.content;
  const { cvUrl } = contact;

  return (
    <FooterBar id="contact">
      <Container>
        <FooterHeading>Let&apos;s build something together.</FooterHeading>
        <FooterLinks>
          {contact.email && (
            <FooterLink href={`mailto:${contact.email}`} $primary>
              E-MAIL
            </FooterLink>
          )}
          {contact.linkedinUrl && (
            <FooterLink href={contact.linkedinUrl} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </FooterLink>
          )}
          {contact.githubUrl && (
            <FooterLink href={contact.githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </FooterLink>
          )}
          {cvUrl && (
            <FooterLink href={cvUrl} target="_blank" rel="noopener noreferrer" data-accent>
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
