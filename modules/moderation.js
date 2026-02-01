
const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mod')
        .setDescription('Comandos de administración y moderación avanzada')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addSubcommand(s => s
            .setName('purge')
            .setDescription('Elimina mensajes de forma masiva')
            .addIntegerOption(o => o.setName('cantidad').setDescription('Número de mensajes a borrar (1-100)').setMinValue(1).setMaxValue(100).setRequired(true)))
        .addSubcommand(s => s
            .setName('vr')
            .setDescription('Verifica a un usuario otorgando una licencia de confianza PW')
            .addUserOption(o => o.setName('usuario').setDescription('Usuario a verificar').setRequired(true)))
        .addSubcommand(s => s
            .setName('warn')
            .setDescription('Aplica una advertencia formal a un usuario')
            .addUserOption(o => o.setName('usuario').setDescription('Usuario a advertir').setRequired(true))
            .addStringOption(o => o.setName('razon').setDescription('Motivo del warn').setRequired(true)))
        .addSubcommand(s => s
            .setName('nick')
            .setDescription('Cambia el apodo de un miembro del servidor')
            .addUserOption(o => o.setName('usuario').setDescription('Usuario objetivo').setRequired(true))
            .addStringOption(o => o.setName('nombre').setDescription('Nuevo apodo').setRequired(true))),

    async execute(interaction, { CONFIG, sendLog }) {
        const sub = interaction.options.getSubcommand();

        // --- LÓGICA PURGE ---
        if (sub === 'purge') {
            const amount = interaction.options.getInteger('cantidad');
            const deleted = await interaction.channel.bulkDelete(amount, true);
            
            const embed = new EmbedBuilder()
                .setTitle('🧹 Limpieza de Chat')
                .setDescription(`Se han eliminado exitosamente **${deleted.size}** mensajes.`)
                .setColor(CONFIG.COLORS.INFO)
                .setTimestamp();

            return interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
        }

        // --- LÓGICA VERIFICACIÓN (VR) ---
        if (sub === 'vr') {
            const member = interaction.options.getMember('usuario');
            const licenseId = `CERT-PW-${Math.random().toString(36).toUpperCase().slice(2, 10)}`;

            const embed = new EmbedBuilder()
                .setTitle('💎 Verificación de Confianza')
                .setThumbnail(member.user.displayAvatarURL())
                .setDescription(`El usuario ${member} ha sido verificado como miembro confiable de **Proyecto World**.`)
                .addFields(
                    { name: 'Estatus', value: '🟢 Verificado / Trusted', inline: true },
                    { name: 'Licencia ID', value: `\`${licenseId}\``, inline: true }
                )
                .setColor(CONFIG.COLORS.SUCCESS)
                .setFooter({ text: 'Official Verification System' })
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
            
            const log = new EmbedBuilder()
                .setTitle('Log: Usuario Verificado')
                .addFields(
                    { name: 'Usuario', value: member.user.tag, inline: true },
                    { name: 'Moderador', value: interaction.user.tag, inline: true },
                    { name: 'ID Licencia', value: licenseId, inline: true }
                )
                .setColor(CONFIG.COLORS.SUCCESS);
            return sendLog(interaction.guild, log);
        }

        // --- LÓGICA WARN ---
        if (sub === 'warn') {
            const user = interaction.options.getUser('usuario');
            const razon = interaction.options.getString('razon');

            const embed = new EmbedBuilder()
                .setTitle('⚠️ Usuario Advertido')
                .setColor(CONFIG.COLORS.ERROR)
                .addFields(
                    { name: 'Usuario', value: `${user.tag}`, inline: true },
                    { name: 'Moderador', value: `${interaction.user.tag}`, inline: true },
                    { name: 'Razón', value: razon }
                )
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
            return sendLog(interaction.guild, embed);
        }

        // --- LÓGICA NICK ---
        if (sub === 'nick') {
            const member = interaction.options.getMember('usuario');
            const newNick = interaction.options.getString('nombre');

            try {
                const oldNick = member.displayName;
                await member.setNickname(newNick);
                return interaction.reply({ content: `✅ Apodo cambiado: **${oldNick}** ➔ **${newNick}**`, flags: [MessageFlags.Ephemeral] });
            } catch (err) {
                return interaction.reply({ content: '❌ No tengo permisos suficientes para cambiar el apodo de este usuario.', flags: [MessageFlags.Ephemeral] });
            }
        }
    }
};
