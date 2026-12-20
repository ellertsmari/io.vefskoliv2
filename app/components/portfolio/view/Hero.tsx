import type { PortfolioContent, PortfolioTextStyle } from "types/portfolioTypes";
import { formatMonth } from "./formatMonth";
import { PORTFOLIO_FONTS } from "./themes";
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
  LastName,
  Tagline,
} from "./Style";

type Props = {
  profile: PortfolioContent["profile"];
  availability: PortfolioContent["availability"];
  showPhoto?: boolean;
  /* Name and second line styles from the Theme step. Empty = today's look. */
  textStyle?: PortfolioTextStyle;
};

export const Hero = ({
  profile,
  availability,
  showPhoto = false,
  textStyle = {},
}: Props) => {
  // The name is one field; only the last word is outlined when shown.
  const words = profile.name.trim().split(/\s+/);
  const lastWord = words.length > 1 ? words.pop() : undefined;
  const headline = profile.headline.trim();
  // Unknown values (e.g. an old draft) fall back to today's fonts
  const nameFont =
    PORTFOLIO_FONTS[textStyle.nameFont ?? "inter"] ?? PORTFOLIO_FONTS.inter;
  const taglineFont =
    PORTFOLIO_FONTS[textStyle.taglineFont ?? "dmSerif"] ?? PORTFOLIO_FONTS.dmSerif;
  const taglineItalic = textStyle.taglineStyle === "italic";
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
        <HeroName $font={nameFont.family}>
          {words.join(" ")}
          {lastWord && (
            <>
              {" "}
              <LastName $nameStyle={textStyle.nameStyle ?? "outline"}>
                {lastWord}
              </LastName>
            </>
          )}
        </HeroName>
        {(headline || tagline) && (
          <HeroLines>
            {headline && <Headline>{headline}</Headline>}
            {tagline && (
              <Tagline
                $font={
                  taglineItalic
                    ? (taglineFont.italicFamily ?? taglineFont.family)
                    : taglineFont.family
                }
                $italic={taglineItalic}
              >
                {tagline}
              </Tagline>
            )}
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
