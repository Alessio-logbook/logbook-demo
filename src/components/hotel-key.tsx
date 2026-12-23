import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";
import { HEADING_FONT } from "../theme";

/** Chiave d'albergo appesa a un chiodo; il ciondolo riporta le notti, se si conoscono. */
export const HotelKey = ({ nights }: { nights?: number }) => {
    const { cloth } = useTheme().palette;
    return (
        <Box
            component="svg"
            viewBox="0 0 100 190"
            role="img"
            aria-label={
                nights
                    ? `${nights} ${nights === 1 ? "notte" : "notti"}`
                    : "Pernottamento"
            }
            sx={{
                display: "block",
                width: 100,
                height: 190,
                // Chiave e ciondolo dondolano attorno al chiodo.
                "& g": {
                    transformOrigin: "50px 16px",
                    transition: "transform .5s cubic-bezier(.3, 1.9, .5, 1)",
                },
                "& .key": { transform: "rotate(-17deg)" },
                "& .fob": { transform: "rotate(5deg)" },
                ".hotel-card:hover & .key": { transform: "rotate(-8deg)" },
                ".hotel-card:hover & .fob": { transform: "rotate(-4deg)" },
            }}
        >
            <defs>
                <linearGradient id="brass" x1="0" x2="1">
                    <stop offset="0" stopColor="#8a6a25" />
                    <stop offset=".45" stopColor="#dcbb68" />
                    <stop offset="1" stopColor="#94722b" />
                </linearGradient>
            </defs>
            <g className="key" fill="url(#brass)" stroke="#6b5120" strokeWidth=".8">
                <path
                    fillRule="evenodd"
                    d="M50 32a19 19 0 1 0 .01 0zM50 40a11 11 0 1 1-.01 0z"
                />
                <rect x="44" y="69" width="12" height="6" rx="1.5" />
                <path d="M46.5 75h7v88q-3.5 5-7 0z" />
                <path d="M46.5 136H31v8h6v5h-6v9h15.500z" />
            </g>
            <g className="fob">
                <path
                    d="M44 42h12q5 0 7 5l19 44q2 5 0 10l-19 48q-2 5-7 5H44q-5 0-7-5l-19-48q-2-5 0-10l19-44q2-5 7-5z"
                    fill={cloth.main}
                    stroke="rgba(0,0,0,.35)"
                />
                <path
                    d="M46 60h8q3 0 4 3l15 31q1 2 0 4l-15 41q-1 3-4 3h-8q-3 0-4-3L27 98q-1-2 0-4l15-31q1-3 4-3z"
                    fill="none"
                    stroke={cloth.contrastText}
                    strokeOpacity=".45"
                />
                <circle cx="50" cy="51" r="4" fill="rgba(0,0,0,.5)" />
                {nights ? (
                    <g
                        fill={cloth.contrastText}
                        textAnchor="middle"
                        fontFamily={HEADING_FONT}
                    >
                        <text x="50" y="109" fontSize="40" fontWeight="850">
                            {nights}
                        </text>
                        <text x="50" y="126" fontSize="16" fontWeight="700">
                            {nights === 1 ? "notte" : "notti"}
                        </text>
                    </g>
                ) : null}
            </g>
            {/* Anello e chiodo stanno davanti a tutto. */}
            <ellipse
                cx="50"
                cy="33"
                rx="10"
                ry="19"
                fill="none"
                stroke="#a9a69c"
                strokeWidth="2.5"
            />
            <circle cx="50" cy="14" r="5" fill="#59544a" />
            <circle cx="48.5" cy="12.5" r="1.6" fill="#cfcabd" />
        </Box>
    );
};
