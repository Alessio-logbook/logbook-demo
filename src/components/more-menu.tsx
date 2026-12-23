import DeleteOutline from "@mui/icons-material/DeleteOutline";
import EditOutlined from "@mui/icons-material/EditOutlined";
import MoreVert from "@mui/icons-material/MoreVert";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import type { SxProps, Theme } from "@mui/material/styles";
import { useState } from "react";

/** Menu «⋮» con Modifica ed Elimina. */
export const MoreMenu = ({
    title,
    onEdit,
    onDelete,
    sx,
}: {
    /** Nome dell'elemento, per gli screen reader. */
    title: string;
    onEdit: () => void;
    onDelete: () => void;
    sx?: SxProps<Theme>;
}) => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const choose = (action: () => void) => () => {
        setAnchor(null);
        action();
    };

    return (
        <>
            <IconButton
                aria-label={`Azioni per «${title}»`}
                aria-haspopup="menu"
                onClick={(event) => setAnchor(event.currentTarget)}
                sx={sx}
            >
                <MoreVert fontSize="small" />
            </IconButton>
            <Menu
                open={!!anchor}
                anchorEl={anchor}
                onClose={() => setAnchor(null)}
            >
                <MenuItem onClick={choose(onEdit)}>
                    <ListItemIcon>
                        <EditOutlined fontSize="small" />
                    </ListItemIcon>
                    Modifica
                </MenuItem>
                <MenuItem
                    onClick={choose(onDelete)}
                    sx={{ color: "error.main" }}
                >
                    <ListItemIcon sx={{ color: "inherit" }}>
                        <DeleteOutline fontSize="small" />
                    </ListItemIcon>
                    Elimina
                </MenuItem>
            </Menu>
        </>
    );
};
