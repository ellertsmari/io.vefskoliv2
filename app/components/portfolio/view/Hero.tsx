import type { PortfolioContent } from "types/portfolioTypes";
import { formatMonth } from "./formatMonth";
import {
  Availability,
  AvailabilityArrow,
  AvailabilityDot,
  Headline,
  HeroLines,
  HeroName,
  HeroPhoto,
  HeroPhotoPlaceholder,
  HeroSection,
  HeroText,
  NameOutline,
  Tagline,
} from "./Style";

type Props = {
  profile: PortfolioContent["profile"];
  availability: PortfolioContent["availability"];
  showPhoto?: boolean;
};

export const Hero = ({ profile, availability, showPhoto = false }: Props) => {
  // The name is one field; only the last word is outlined when shown.
  const words = profile.name.trim().split(/\s+/);
  const lastWord = words.length > 1 ? words.pop() : undefined;
  const headline = profile.headline.trim();
  const tagline = profile.tagline.trim();

  const badge = availability.openToInternships && (
    <Availability>
      <AvailabilityDot aria-hidden="true" />
      <span>
        Open for work/internship <AvailabilityArrow aria-hidden="true" />{" "}
        {/* A non-breaking space keeps "January 2027" together on a phone. */}
        {formatMonth(availability.availableFrom).replace(" ", "\u00A0")}
      </span>
    </Availability>
  );

  return (
    <HeroSection $withPhoto={showPhoto}>
      <HeroText>
        <HeroName>
          {words.join(" ")}
          {lastWord && (
            <>
              {" "}
              <NameOutline>{lastWord}</NameOutline>
            </>
          )}
        </HeroName>
        {(headline || tagline) && (
          <HeroLines>
            {headline && <Headline>{headline}</Headline>}
            {tagline && <Tagline>{tagline}</Tagline>}
          </HeroLines>
        )}
        {badge}
      </HeroText>
      {showPhoto &&
        (profile.photoUrl ? (
          <HeroPhoto>
            {/* eslint-disable-next-line @next/next/no-img-element -- students host photos anywhere */}
            <img src={profile.photoUrl} alt={profile.name} />
          </HeroPhoto>
        ) : (
          <HeroPhotoPlaceholder aria-hidden="true">[ Photo ]</HeroPhotoPlaceholder>
        ))}
    </HeroSection>
  );
};
