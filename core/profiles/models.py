from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings

class User(AbstractUser):
    # The username will act as the unique subdomain for the user
    username = models.CharField(max_length=150, unique=True)

    def __str__(self):
        return self.username

class Profile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile')
    title = models.CharField(max_length=255, blank=True)
    bio = models.TextField(blank=True)
    avatar_url = models.URLField(blank=True, null=True)
    theme = models.CharField(max_length=50, default='light')

    def __str__(self):
        return f"{self.user.username}'s Profile"

class Block(models.Model):
    BLOCK_TYPES = (
        ('link', 'Link'),
        ('text', 'Text'),
        ('image', 'Image'),
        ('video', 'Video'),
        ('header', 'Header'),
        ('separator', 'Separator'),
        ('socials', 'Social Icons'),
    )

    profile = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='blocks')
    block_type = models.CharField(max_length=20, choices=BLOCK_TYPES)
    # Storing block content flexibly as JSON (e.g., {"url": "...", "label": "..."})
    content = models.JSONField(default=dict)
    order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']

    def __str__(self):
        return f"{self.block_type} block for {self.profile.user.username}"
